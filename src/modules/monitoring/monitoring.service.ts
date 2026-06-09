import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { BusinessException } from '@common/exceptions/business.exception';
import {
  MapPointQueryDto,
  HistoryQueryDto,
  RealtimeQueryDto,
  MapPointResponseDto,
  HistoryResponseDto,
  RealtimeDataDto,
  DeviceStatusStatsDto,
  Granularity,
  AggregateFunction,
  HistoryDataPointDto,
} from './dto/monitoring.dto';
import { DeviceStatus, DeviceType } from '@prisma/client';

@Injectable()
export class MonitoringService {
  constructor(private readonly prisma: PrismaService) {}

  async getMapPoints(query: MapPointQueryDto): Promise<MapPointResponseDto[]> {
    const { bounds, deviceType, status } = query;

    let sql = `
      SELECT
        id,
        "deviceCode",
        "deviceName",
        "deviceType",
        status,
        longitude,
        latitude,
        address,
        "lastReportAt"
      FROM "Device"
      WHERE "isActive" = true
    `;

    const params: any[] = [];
    let paramIndex = 1;

    if (bounds) {
      const { minLng, minLat, maxLng, maxLat } = bounds;
      sql += `
        AND ST_Intersects(
          location,
          ST_MakeEnvelope($${paramIndex}, $${paramIndex + 1}, $${paramIndex + 2}, $${paramIndex + 3}, 4326)
        )
      `;
      params.push(minLng, minLat, maxLng, maxLat);
      paramIndex += 4;
    }

    if (deviceType) {
      sql += ` AND "deviceType" = $${paramIndex}::"DeviceType"`;
      params.push(deviceType);
      paramIndex++;
    }

    if (status) {
      sql += ` AND status = $${paramIndex}::"DeviceStatus"`;
      params.push(status);
      paramIndex++;
    }

    sql += ` AND longitude IS NOT NULL AND latitude IS NOT NULL`;

    const result = await this.prisma.$queryRawUnsafe(sql, ...params);

    return (result as any[]).map((device) => ({
      id: device.id,
      deviceCode: device.deviceCode,
      deviceName: device.deviceName,
      deviceType: device.deviceType as DeviceType,
      status: device.status as DeviceStatus,
      longitude: device.longitude,
      latitude: device.latitude,
      address: device.address,
      lastReportAt: device.lastReportAt,
    }));
  }

  async getHistoryData(query: HistoryQueryDto): Promise<HistoryResponseDto> {
    const { deviceId, metricName, startTime, endTime, granularity, aggregateFunction } = query;

    const device = await this.prisma.device.findUnique({
      where: { id: deviceId },
      select: { id: true, isActive: true },
    });

    if (!device) {
      throw new BusinessException('设备不存在');
    }

    if (!device.isActive) {
      throw new BusinessException('设备已停用');
    }

    const now = new Date();
    const actualStartTime = startTime || new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const actualEndTime = endTime || now;

    if (actualStartTime >= actualEndTime) {
      throw new BusinessException('开始时间必须早于结束时间');
    }

    const actualGranularity =
      granularity || this.autoSelectGranularity(actualStartTime, actualEndTime);
    const actualAggregateFunction = aggregateFunction || AggregateFunction.AVG;

    const timeBucketExpr = this.getTimeBucketExpression(actualGranularity);
    const aggregateExpr = this.getAggregateExpression(actualAggregateFunction);

    const sql = `
      SELECT
        ${timeBucketExpr} AS timestamp,
        ${aggregateExpr} AS value,
        (SELECT unit FROM "DeviceDataReport" WHERE "deviceId" = $1 AND "metricName" = $2 LIMIT 1) AS unit
      FROM "DeviceDataReport"
      WHERE
        "deviceId" = $1
        AND "metricName" = $2
        AND "reportTime" >= $3
        AND "reportTime" <= $4
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    const result = await this.prisma.$queryRawUnsafe(
      sql,
      deviceId,
      metricName,
      actualStartTime,
      actualEndTime,
    );

    const rows = result as any[];
    const unit = rows.length > 0 ? rows[0].unit : '';

    const data: HistoryDataPointDto[] = rows.map((row) => ({
      timestamp: row.timestamp,
      value: parseFloat(row.value),
    }));

    return {
      deviceId,
      metricName,
      unit,
      granularity: actualGranularity,
      aggregateFunction: actualAggregateFunction,
      data,
    };
  }

  async getRealtimeData(query: RealtimeQueryDto): Promise<RealtimeDataDto[]> {
    const { deviceIds } = query;

    const whereClause: any = {
      isActive: true,
    };

    if (deviceIds && deviceIds.length > 0) {
      whereClause.id = { in: deviceIds };
    }

    const devices = await this.prisma.device.findMany({
      where: whereClause,
      select: {
        id: true,
        deviceCode: true,
        deviceName: true,
        deviceType: true,
        status: true,
        lastReportAt: true,
      },
    });

    if (devices.length === 0) {
      return [];
    }

    const deviceIdsList = devices.map((d) => d.id);

    const latestReportsSql = `
      SELECT DISTINCT ON ("deviceId", "metricName")
        "deviceId",
        "metricName",
        "metricValue",
        unit,
        "isAbnormal",
        "reportTime"
      FROM "DeviceDataReport"
      WHERE "deviceId" = ANY($1::uuid[])
      ORDER BY "deviceId", "metricName", "reportTime" DESC
    `;

    const reportsResult = await this.prisma.$queryRawUnsafe(latestReportsSql, deviceIdsList);
    const reports = reportsResult as any[];

    const reportsByDevice = new Map<string, Map<string, any>>();
    const latestReportTimeByDevice = new Map<string, Date>();

    for (const report of reports) {
      if (!reportsByDevice.has(report.deviceId)) {
        reportsByDevice.set(report.deviceId, new Map());
      }
      reportsByDevice.get(report.deviceId)!.set(report.metricName, report);

      const currentLatest = latestReportTimeByDevice.get(report.deviceId);
      if (!currentLatest || report.reportTime > currentLatest) {
        latestReportTimeByDevice.set(report.deviceId, report.reportTime);
      }
    }

    return devices.map((device) => {
      const deviceReports = reportsByDevice.get(device.id) || new Map();
      const hasData = deviceReports.size > 0;
      const metrics: Record<string, { value: number; unit: string; isAbnormal: boolean }> = {};

      let reportTime: Date | string = '暂未上报';

      if (hasData) {
        reportTime = latestReportTimeByDevice.get(device.id) || device.lastReportAt || '暂未上报';

        for (const [metricName, report] of deviceReports.entries()) {
          metrics[metricName] = {
            value: report.metricValue,
            unit: report.unit,
            isAbnormal: report.isAbnormal,
          };
        }
      }

      return {
        deviceId: device.id,
        deviceCode: device.deviceCode,
        deviceName: device.deviceName,
        deviceType: device.deviceType,
        status: device.status,
        reportTime,
        metrics,
        hasData,
      };
    });
  }

  async getDeviceStatusStats(): Promise<DeviceStatusStatsDto[]> {
    const result = await this.prisma.device.groupBy({
      by: ['status'],
      where: { isActive: true },
      _count: {
        status: true,
      },
    });

    const allStatuses = Object.values(DeviceStatus);
    const statsMap = new Map<DeviceStatus, number>();

    for (const status of allStatuses) {
      statsMap.set(status, 0);
    }

    for (const item of result) {
      statsMap.set(item.status, item._count.status);
    }

    return allStatuses.map((status) => ({
      status,
      count: statsMap.get(status) || 0,
    }));
  }

  private autoSelectGranularity(startTime: Date, endTime: Date): Granularity {
    const durationMs = endTime.getTime() - startTime.getTime();
    const durationHours = durationMs / (1000 * 60 * 60);
    const durationDays = durationHours / 24;

    if (durationHours <= 1) {
      return Granularity.MIN_1;
    } else if (durationHours <= 6) {
      return Granularity.MIN_5;
    } else if (durationHours <= 24) {
      return Granularity.MIN_15;
    } else if (durationDays <= 7) {
      return Granularity.HOUR_1;
    } else {
      return Granularity.DAY_1;
    }
  }

  private getTimeBucketExpression(granularity: Granularity): string {
    const intervalSeconds: Record<Granularity, number> = {
      [Granularity.MIN_1]: 60,
      [Granularity.MIN_5]: 300,
      [Granularity.MIN_15]: 900,
      [Granularity.HOUR_1]: 3600,
      [Granularity.DAY_1]: 86400,
    };

    const seconds = intervalSeconds[granularity];
    return `to_timestamp(floor(extract(epoch from "reportTime") / ${seconds}) * ${seconds})`;
  }

  private getAggregateExpression(func: AggregateFunction): string {
    const exprMap: Record<AggregateFunction, string> = {
      [AggregateFunction.AVG]: 'AVG("metricValue")',
      [AggregateFunction.MAX]: 'MAX("metricValue")',
      [AggregateFunction.MIN]: 'MIN("metricValue")',
      [AggregateFunction.FIRST]: '(array_agg("metricValue" ORDER BY "reportTime" ASC))[1]',
      [AggregateFunction.LAST]: '(array_agg("metricValue" ORDER BY "reportTime" DESC))[1]',
    };

    return exprMap[func];
  }
}
