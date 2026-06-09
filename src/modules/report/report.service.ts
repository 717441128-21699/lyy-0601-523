import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { AlarmLevel, AlarmStatus, WorkorderStatus, DeviceStatus } from '@prisma/client';
import { ReportQueryDto, ExportQueryDto } from './dto/report.dto';
import {
  AlarmStatsResult,
  WorkorderStatsResult,
  DeviceStatsResult,
  DutyStatsResult,
  ReportDimension,
  ExportType,
  EXPORT_SHEET_NAMES,
  EXPORT_COLUMNS,
} from './types/report.types';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import * as dayjs from 'dayjs';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getAlarmStats(queryDto: ReportQueryDto): Promise<AlarmStatsResult> {
    const { startTime, endTime, dimension = 'day', deviceType } = queryDto;

    const periods = this.generatePeriods(startTime, endTime, dimension);

    const where: any = {
      firstOccurTime: {
        gte: startTime,
        lte: endTime,
      },
    };

    if (deviceType) {
      where.device = {
        deviceType,
      };
    }

    const alarms = await this.prisma.alarm.findMany({
      where,
      include: {
        device: {
          select: {
            deviceType: true,
          },
        },
      },
    });

    const items = periods.map((period) => {
      const periodAlarms = alarms.filter((alarm) =>
        this.isInPeriod(alarm.firstOccurTime, period, dimension),
      );

      const processedAlarms = periodAlarms.filter(
        (a) => a.status === AlarmStatus.CLOSED || a.status === AlarmStatus.PROCESSING,
      );

      const processingTimes = processedAlarms
        .filter((a) => a.closeAt)
        .map((a) => a.closeAt!.getTime() - a.firstOccurTime.getTime());

      const avgProcessingTime =
        processingTimes.length > 0
          ? Math.round(processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length / 60000)
          : 0;

      return {
        period: this.formatPeriod(period, dimension),
        total: periodAlarms.length,
        critical: periodAlarms.filter((a) => a.alarmLevel === AlarmLevel.CRITICAL).length,
        major: periodAlarms.filter((a) => a.alarmLevel === AlarmLevel.MAJOR).length,
        minor: periodAlarms.filter((a) => a.alarmLevel === AlarmLevel.MINOR).length,
        warning: periodAlarms.filter((a) => a.alarmLevel === AlarmLevel.WARNING).length,
        processed: processedAlarms.length,
        processingRate:
          periodAlarms.length > 0
            ? Math.round((processedAlarms.length / periodAlarms.length) * 10000) / 100
            : 0,
        avgProcessingTime,
      };
    });

    const totalAlarms = alarms.length;
    const totalProcessed = alarms.filter(
      (a) => a.status === AlarmStatus.CLOSED || a.status === AlarmStatus.PROCESSING,
    ).length;

    const allProcessingTimes = alarms
      .filter((a) => a.closeAt)
      .map((a) => a.closeAt!.getTime() - a.firstOccurTime.getTime());

    const overallAvgTime =
      allProcessingTimes.length > 0
        ? Math.round(
            allProcessingTimes.reduce((a, b) => a + b, 0) / allProcessingTimes.length / 60000,
          )
        : 0;

    return {
      items,
      summary: {
        total: totalAlarms,
        processed: totalProcessed,
        processingRate:
          totalAlarms > 0 ? Math.round((totalProcessed / totalAlarms) * 10000) / 100 : 0,
        avgProcessingTime: overallAvgTime,
      },
    };
  }

  async getWorkorderStats(queryDto: ReportQueryDto): Promise<WorkorderStatsResult> {
    const { startTime, endTime, dimension = 'day' } = queryDto;

    const periods = this.generatePeriods(startTime, endTime, dimension);

    const workorders = await this.prisma.workorder.findMany({
      where: {
        createdAt: {
          gte: startTime,
          lte: endTime,
        },
      },
    });

    const items = periods.map((period) => {
      const periodWorkorders = workorders.filter((wo) =>
        this.isInPeriod(wo.createdAt, period, dimension),
      );

      const completedWorkorders = periodWorkorders.filter(
        (wo) => wo.status === WorkorderStatus.COMPLETED || wo.status === WorkorderStatus.CLOSED,
      );

      const processingTimes = completedWorkorders
        .filter((wo) => wo.actualFinishTime)
        .map((wo) => wo.actualFinishTime!.getTime() - wo.createdAt.getTime());

      const avgProcessingTime =
        processingTimes.length > 0
          ? Math.round(processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length / 60000)
          : 0;

      return {
        period: this.formatPeriod(period, dimension),
        total: periodWorkorders.length,
        pending: periodWorkorders.filter((wo) => wo.status === WorkorderStatus.PENDING).length,
        processing: periodWorkorders.filter((wo) => wo.status === WorkorderStatus.PROCESSING)
          .length,
        completed: periodWorkorders.filter((wo) => wo.status === WorkorderStatus.COMPLETED).length,
        closed: periodWorkorders.filter((wo) => wo.status === WorkorderStatus.CLOSED).length,
        highPriority: periodWorkorders.filter(
          (wo) => wo.priority === AlarmLevel.CRITICAL || wo.priority === AlarmLevel.MAJOR,
        ).length,
        mediumPriority: periodWorkorders.filter((wo) => wo.priority === AlarmLevel.MINOR).length,
        lowPriority: periodWorkorders.filter((wo) => wo.priority === AlarmLevel.WARNING).length,
        completionRate:
          periodWorkorders.length > 0
            ? Math.round((completedWorkorders.length / periodWorkorders.length) * 10000) / 100
            : 0,
        avgProcessingTime,
      };
    });

    const totalWorkorders = workorders.length;
    const totalCompleted = workorders.filter(
      (wo) => wo.status === WorkorderStatus.COMPLETED || wo.status === WorkorderStatus.CLOSED,
    ).length;

    const allProcessingTimes = workorders
      .filter((wo) => wo.actualFinishTime)
      .map((wo) => wo.actualFinishTime!.getTime() - wo.createdAt.getTime());

    const overallAvgTime =
      allProcessingTimes.length > 0
        ? Math.round(
            allProcessingTimes.reduce((a, b) => a + b, 0) / allProcessingTimes.length / 60000,
          )
        : 0;

    return {
      items,
      summary: {
        total: totalWorkorders,
        completed: totalCompleted,
        completionRate:
          totalWorkorders > 0 ? Math.round((totalCompleted / totalWorkorders) * 10000) / 100 : 0,
        avgProcessingTime: overallAvgTime,
      },
    };
  }

  async getDeviceStats(queryDto: ReportQueryDto): Promise<DeviceStatsResult> {
    const { startTime, endTime, dimension = 'day', deviceType } = queryDto;

    const where: any = {
      isActive: true,
    };

    if (deviceType) {
      where.deviceType = deviceType;
    }

    const devices = await this.prisma.device.findMany({
      where,
      include: {
        dataReports: {
          where: {
            reportTime: {
              gte: startTime,
              lte: endTime,
            },
          },
        },
      },
    });

    const periods = this.generatePeriods(startTime, endTime, dimension);

    const items: any[] = [];

    for (const device of devices) {
      for (const period of periods) {
        const periodReports = device.dataReports.filter((report) =>
          this.isInPeriod(report.reportTime, period, dimension),
        );

        const totalReports = periodReports.length;
        const expectedReports = this.calculateExpectedReports(period, dimension);
        const abnormalCount = periodReports.filter((r) => r.isAbnormal).length;

        const reportRate =
          expectedReports > 0 ? Math.round((totalReports / expectedReports) * 10000) / 100 : 0;

        const onlineRate =
          totalReports > 0 &&
          periodReports.some((r) =>
            dayjs(r.reportTime).isAfter(dayjs(period.end).subtract(1, 'hour')),
          )
            ? 100
            : totalReports > 0
              ? Math.round((totalReports / expectedReports) * 10000) / 100
              : 0;

        items.push({
          deviceId: device.id,
          deviceCode: device.deviceCode,
          deviceName: device.deviceName,
          deviceType: device.deviceType,
          onlineRate,
          reportRate,
          abnormalCount,
          totalReports,
          period: this.formatPeriod(period, dimension),
        });
      }
    }

    const totalDevices = devices.length;
    const onlineDevices = devices.filter(
      (d) =>
        d.status === DeviceStatus.ONLINE &&
        d.lastReportAt &&
        dayjs(d.lastReportAt).isAfter(dayjs().subtract(24, 'hour')),
    ).length;

    const allReports = devices.flatMap((d) => d.dataReports);
    const totalAbnormalCount = allReports.filter((r) => r.isAbnormal).length;

    const avgOnlineRate =
      items.length > 0 ? Math.round(items.reduce((a, b) => a + b.onlineRate, 0) / items.length) : 0;
    const avgReportRate =
      items.length > 0 ? Math.round(items.reduce((a, b) => a + b.reportRate, 0) / items.length) : 0;

    return {
      items,
      summary: {
        totalDevices,
        onlineDevices,
        averageOnlineRate: avgOnlineRate,
        averageReportRate: avgReportRate,
        totalAbnormalCount,
      },
    };
  }

  async getDutyStats(queryDto: ReportQueryDto): Promise<DutyStatsResult> {
    const { startTime, endTime, dimension = 'day', department } = queryDto;

    const userWhere: any = {
      isActive: true,
    };

    if (department) {
      userWhere.department = department;
    }

    const users = await this.prisma.user.findMany({
      where: userWhere,
      include: {
        dutyRosters: {
          where: {
            dutyDate: {
              gte: startTime,
              lte: endTime,
            },
          },
        },
        processedLogs: {
          where: {
            createdAt: {
              gte: startTime,
              lte: endTime,
            },
          },
        },
      },
    });

    const rosters = await this.prisma.dutyRoster.findMany({
      where: {
        dutyDate: {
          gte: startTime,
          lte: endTime,
        },
        user: userWhere,
      },
    });

    const alarmAudits = await this.prisma.alarmAudit.findMany({
      where: {
        auditTime: {
          gte: startTime,
          lte: endTime,
        },
        auditor: userWhere,
      },
    });

    const periods = this.generatePeriods(startTime, endTime, dimension);

    const items: any[] = [];

    for (const user of users) {
      for (const period of periods) {
        const periodDuties = rosters.filter(
          (r) => r.userId === user.id && this.isInPeriod(r.dutyDate, period, dimension),
        );

        const periodAudits = alarmAudits.filter(
          (a) => a.auditorId === user.id && this.isInPeriod(a.auditTime, period, dimension),
        );

        const periodLogs = user.processedLogs.filter((log) =>
          this.isInPeriod(log.createdAt, period, dimension),
        );

        items.push({
          userId: user.id,
          username: user.username,
          realName: user.realName,
          dutyCount: periodDuties.length,
          alarmProcessed: periodAudits.length,
          workorderProcessed: periodLogs.length,
          period: this.formatPeriod(period, dimension),
        });
      }
    }

    return {
      items,
      summary: {
        totalDutyCount: rosters.length,
        totalAlarmProcessed: alarmAudits.length,
        totalWorkorderProcessed: users.reduce((sum, u) => sum + u.processedLogs.length, 0),
      },
    };
  }

  async exportToExcel(queryDto: ExportQueryDto, type: ExportType, res: Response): Promise<void> {
    const { startTime, endTime } = queryDto;

    const workbook = new ExcelJS.Workbook();
    const sheetName = EXPORT_SHEET_NAMES[type] || '数据导出';
    const worksheet = workbook.addWorksheet(sheetName);

    const columns = EXPORT_COLUMNS[type];
    worksheet.columns = columns;

    let data: any[] = [];

    switch (type) {
      case 'alarm':
        data = await this.getAlarmExportData(startTime, endTime);
        break;
      case 'workorder':
        data = await this.getWorkorderExportData(startTime, endTime);
        break;
      case 'device':
        data = await this.getDeviceExportData();
        break;
      case 'event':
        data = await this.getEventExportData(startTime, endTime);
        break;
      default:
        throw new BusinessException('不支持的导出类型');
    }

    if (data.length === 0) {
      throw new NotFoundException('没有可导出的数据');
    }

    const rows = data.map((item) => {
      const row: any = {};
      columns.forEach((col) => {
        let value = item[col.key];
        if (value instanceof Date) {
          value = dayjs(value).format('YYYY-MM-DD HH:mm:ss');
        }
        row[col.key] = value ?? '';
      });
      return row;
    });

    worksheet.addRows(rows);

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    columns.forEach((col, index) => {
      worksheet.getColumn(index + 1).alignment = { vertical: 'middle', horizontal: 'left' };
    });

    const timestamp = dayjs().format('YYYYMMDDHHmmss');
    const filename = `${sheetName}_${timestamp}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  private async getAlarmExportData(startTime: Date, endTime: Date): Promise<any[]> {
    return this.prisma.alarm.findMany({
      where: {
        firstOccurTime: {
          gte: startTime,
          lte: endTime,
        },
      },
      include: {
        device: {
          select: {
            deviceName: true,
          },
        },
      },
      orderBy: {
        firstOccurTime: 'desc',
      },
    });
  }

  private async getWorkorderExportData(startTime: Date, endTime: Date): Promise<any[]> {
    return this.prisma.workorder
      .findMany({
        where: {
          createdAt: {
            gte: startTime,
            lte: endTime,
          },
        },
        include: {
          assignedTo: {
            select: {
              realName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
      .then((workorders) =>
        workorders.map((wo) => ({
          ...wo,
          assignedToName: wo.assignedTo?.realName || '',
        })),
      );
  }

  private async getDeviceExportData(): Promise<any[]> {
    return this.prisma.device.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        deviceCode: 'asc',
      },
    });
  }

  private async getEventExportData(startTime: Date, endTime: Date): Promise<any[]> {
    return this.prisma.waterSupplyEvent.findMany({
      where: {
        startTime: {
          gte: startTime,
          lte: endTime,
        },
      },
      orderBy: {
        startTime: 'desc',
      },
    });
  }

  private generatePeriods(
    startTime: Date,
    endTime: Date,
    dimension: ReportDimension,
  ): Array<{ start: Date; end: Date }> {
    const periods: Array<{ start: Date; end: Date }> = [];
    let current = dayjs(startTime).startOf(dimension === 'day' ? 'day' : dimension);
    const end = dayjs(endTime).endOf(dimension === 'day' ? 'day' : dimension);

    while (current.isBefore(end) || current.isSame(end)) {
      const periodStart = current.toDate();
      const periodEnd = current.endOf(dimension === 'day' ? 'day' : dimension).toDate();
      periods.push({ start: periodStart, end: periodEnd });

      if (dimension === 'day') {
        current = current.add(1, 'day');
      } else if (dimension === 'week') {
        current = current.add(1, 'week');
      } else if (dimension === 'month') {
        current = current.add(1, 'month');
      } else {
        current = current.add(1, 'year');
      }
    }

    return periods;
  }

  private isInPeriod(
    date: Date,
    period: { start: Date; end: Date },
    _dimension: ReportDimension,
  ): boolean {
    const d = dayjs(date);
    return d.isAfter(dayjs(period.start)) && d.isBefore(dayjs(period.end).add(1, 'millisecond'));
  }

  private formatPeriod(period: { start: Date; end: Date }, dimension: ReportDimension): string {
    const start = dayjs(period.start);
    const end = dayjs(period.end);

    if (dimension === 'day') {
      return start.format('YYYY-MM-DD');
    } else if (dimension === 'week') {
      return `${start.format('YYYY-MM-DD')} ~ ${end.format('YYYY-MM-DD')}`;
    } else if (dimension === 'month') {
      return start.format('YYYY-MM');
    } else {
      return start.format('YYYY');
    }
  }

  private calculateExpectedReports(
    period: { start: Date; end: Date },
    _dimension: ReportDimension,
  ): number {
    const durationHours = dayjs(period.end).diff(dayjs(period.start), 'hour');
    return Math.max(1, Math.floor(durationHours));
  }
}
