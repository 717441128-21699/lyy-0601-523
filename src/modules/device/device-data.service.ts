import { Inject, Injectable, Optional } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { AlarmLevel, DeviceDataReport, Prisma } from '@prisma/client';
import { DataReportDto, DataReportQueryDto } from './dto/data-report.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { DeviceThresholdService } from './device-threshold.service';
import { DeviceService } from './device.service';
import { NotFoundException } from '@common/exceptions/business.exception';
import { generateDeduplicationKey } from '@common/utils/generator.utils';
import { ALARM_SERVICE } from '@common/tokens';

export interface AlarmService {
  createAlarm(data: {
    deviceId: string;
    alarmLevel: AlarmLevel;
    alarmType: string;
    alarmTitle: string;
    alarmContent: string;
    metricName?: string;
    metricValue?: number;
    thresholdValue?: number;
    deduplicationKey: string;
  }): Promise<any>;
}

interface ThresholdCheckResult {
  isAbnormal: boolean;
  alarmLevel: AlarmLevel | null;
  thresholdValue: number | null;
}

@Injectable()
export class DeviceDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly thresholdService: DeviceThresholdService,
    private readonly deviceService: DeviceService,
    @Optional() @Inject(ALARM_SERVICE) private readonly alarmService?: AlarmService,
  ) {}

  async reportData(reportDto: DataReportDto): Promise<DeviceDataReport> {
    const device = await this.deviceService.getDeviceById(reportDto.deviceId);

    const thresholdCheck = await this.checkThreshold(
      reportDto.deviceId,
      reportDto.metricName,
      reportDto.metricValue,
    );

    const reportTime = reportDto.reportTime || new Date();

    const dataReport = await this.prisma.deviceDataReport.create({
      data: {
        deviceId: reportDto.deviceId,
        metricName: reportDto.metricName,
        metricValue: reportDto.metricValue,
        unit: reportDto.unit,
        reportTime,
        isAbnormal: thresholdCheck.isAbnormal,
        alarmLevel: thresholdCheck.alarmLevel,
        rawData: reportDto.rawData,
      },
    });

    await this.deviceService.updateLastReportTime(reportDto.deviceId);

    if (thresholdCheck.isAbnormal && thresholdCheck.alarmLevel) {
      await this.triggerAlarm(
        reportDto.deviceId,
        reportDto.metricName,
        reportDto.metricValue,
        thresholdCheck.alarmLevel,
        thresholdCheck.thresholdValue,
        device.deviceName,
      );
    }

    return dataReport;
  }

  async batchReportData(reportDtos: DataReportDto[]): Promise<DeviceDataReport[]> {
    const results: DeviceDataReport[] = [];

    for (const reportDto of reportDtos) {
      const result = await this.reportData(reportDto);
      results.push(result);
    }

    return results;
  }

  async getDataReportById(id: string): Promise<DeviceDataReport> {
    const report = await this.prisma.deviceDataReport.findUnique({
      where: { id },
    });

    if (!report) {
      throw new NotFoundException('数据上报记录不存在');
    }

    return report;
  }

  async getDataReportList(
    queryDto: DataReportQueryDto,
  ): Promise<PaginatedResult<DeviceDataReport>> {
    const {
      page,
      pageSize,
      skip,
      take,
      deviceId,
      metricName,
      isAbnormal,
      alarmLevel,
      startTime,
      endTime,
    } = queryDto;

    const where: Prisma.DeviceDataReportWhereInput = {};

    if (deviceId) {
      where.deviceId = deviceId;
    }

    if (metricName) {
      where.metricName = metricName;
    }

    if (isAbnormal !== undefined) {
      where.isAbnormal = isAbnormal;
    }

    if (alarmLevel) {
      where.alarmLevel = alarmLevel;
    }

    if (startTime || endTime) {
      where.reportTime = {};
      if (startTime) {
        where.reportTime.gte = startTime;
      }
      if (endTime) {
        where.reportTime.lte = endTime;
      }
    }

    const [list, total] = await Promise.all([
      this.prisma.deviceDataReport.findMany({
        where,
        skip,
        take,
        orderBy: { reportTime: 'desc' },
      }),
      this.prisma.deviceDataReport.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  private async checkThreshold(
    deviceId: string,
    metricName: string,
    metricValue: number,
  ): Promise<ThresholdCheckResult> {
    const threshold = await this.thresholdService.getThresholdByDeviceAndMetric(
      deviceId,
      metricName,
    );

    if (!threshold || !threshold.enabled) {
      return {
        isAbnormal: false,
        alarmLevel: null,
        thresholdValue: null,
      };
    }

    let isAbnormal = false;
    let alarmLevel: AlarmLevel | null = null;
    let thresholdValue: number | null = null;

    if (threshold.criticalMin !== null && threshold.criticalMin !== undefined) {
      if (metricValue < threshold.criticalMin) {
        isAbnormal = true;
        alarmLevel = AlarmLevel.CRITICAL;
        thresholdValue = threshold.criticalMin;
      }
    }

    if (threshold.criticalMax !== null && threshold.criticalMax !== undefined) {
      if (metricValue > threshold.criticalMax) {
        isAbnormal = true;
        alarmLevel = AlarmLevel.CRITICAL;
        thresholdValue = threshold.criticalMax;
      }
    }

    if (!isAbnormal) {
      if (threshold.warningMin !== null && threshold.warningMin !== undefined) {
        if (metricValue < threshold.warningMin) {
          isAbnormal = true;
          alarmLevel = AlarmLevel.WARNING;
          thresholdValue = threshold.warningMin;
        }
      }

      if (threshold.warningMax !== null && threshold.warningMax !== undefined) {
        if (metricValue > threshold.warningMax) {
          isAbnormal = true;
          alarmLevel = AlarmLevel.WARNING;
          thresholdValue = threshold.warningMax;
        }
      }
    }

    return {
      isAbnormal,
      alarmLevel,
      thresholdValue,
    };
  }

  private async triggerAlarm(
    deviceId: string,
    metricName: string,
    metricValue: number,
    alarmLevel: AlarmLevel,
    thresholdValue: number | null,
    deviceName: string,
  ): Promise<void> {
    if (!this.alarmService) {
      return;
    }

    const levelText = alarmLevel === AlarmLevel.CRITICAL ? '严重' : '预警';
    const alarmType = `${metricName}_${alarmLevel}`;
    const alarmTitle = `${deviceName} ${metricName} ${levelText}`;
    const alarmContent = `设备[${deviceName}]指标[${metricName}]当前值为${metricValue}，${levelText}阈值为${thresholdValue}，请及时处理。`;

    const deduplicationKey = generateDeduplicationKey(deviceId, metricName, alarmLevel);

    try {
      await this.alarmService.createAlarm({
        deviceId,
        alarmLevel,
        alarmType,
        alarmTitle,
        alarmContent,
        metricName,
        metricValue,
        thresholdValue,
        deduplicationKey,
      });
    } catch (error) {
      console.error('触发告警失败:', error);
    }
  }

  async getLatestDataByDeviceId(
    deviceId: string,
    metricName?: string,
  ): Promise<DeviceDataReport | null> {
    const where: Prisma.DeviceDataReportWhereInput = {
      deviceId,
    };

    if (metricName) {
      where.metricName = metricName;
    }

    return this.prisma.deviceDataReport.findFirst({
      where,
      orderBy: { reportTime: 'desc' },
    });
  }
}
