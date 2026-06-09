import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@common/prisma/prisma.service';
import { RedisService } from '@common/redis/redis.service';
import { Alarm, AlarmLevel, AlarmStatus, Prisma } from '@prisma/client';
import {
  QueryAlarmDto,
  CloseAlarmDto,
  MergeAlarmsDto,
  QueryMergeableAlarmsDto,
} from './dto/alarm.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { generateAlarmNo, generateDeduplicationKey } from '@common/utils/generator.utils';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import { CurrentUserPayload } from '@common/decorators/current-user.decorator';
import {
  CreateAlarmParams,
  AlarmNotificationData,
  ALARM_DEDUPLICATION_TTL,
  REQUIRES_AUDIT_LEVELS,
  ALARM_ESCALATION_TIMEOUT,
  ALARM_CLEANUP_DAYS,
} from './types/alarm.types';
import { NOTIFICATION_SERVICE } from '@common/tokens';
import * as dayjs from 'dayjs';

export interface NotificationService {
  sendAlarmNotification(data: AlarmNotificationData): Promise<void>;
}

@Injectable()
export class AlarmService {
  private readonly logger = new Logger(AlarmService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    @Optional()
    @Inject(NOTIFICATION_SERVICE)
    private readonly notificationService?: NotificationService,
  ) {}

  async createAlarm(params: CreateAlarmParams & { deduplicationKey?: string }): Promise<Alarm> {
    const {
      deviceId,
      metricName,
      alarmLevel,
      metricValue,
      thresholdValue,
      alarmType = 'threshold_exceed',
      alarmTitle,
      alarmContent,
      deduplicationKey: providedDeduplicationKey,
    } = params;

    const deduplicationKey =
      providedDeduplicationKey || generateDeduplicationKey(deviceId, metricName, alarmLevel);

    const lockKey = `alarm:lock:${deduplicationKey}`;
    const lockAcquired = await this.redisService.setNx(lockKey, '1', 10);

    if (!lockAcquired) {
      throw new BusinessException('告警生成中，请稍后重试');
    }

    try {
      const existingAlarm = await this.prisma.alarm.findFirst({
        where: {
          deduplicationKey,
          status: {
            in: [AlarmStatus.PENDING, AlarmStatus.PROCESSING, AlarmStatus.ACKNOWLEDGED],
          },
          lastOccurTime: {
            gte: dayjs().subtract(ALARM_DEDUPLICATION_TTL, 'second').toDate(),
          },
        },
        orderBy: {
          firstOccurTime: 'desc',
        },
      });

      if (existingAlarm) {
        return this.updateExistingAlarm(existingAlarm.id, metricValue);
      }

      const device = await this.prisma.device.findUnique({
        where: { id: deviceId },
        select: { deviceName: true },
      });

      if (!device) {
        throw new NotFoundException('设备不存在');
      }

      const title =
        alarmTitle || this.generateAlarmTitle(device.deviceName, metricName, alarmLevel);
      const content =
        alarmContent ||
        this.generateAlarmContent(
          device.deviceName,
          metricName,
          metricValue,
          thresholdValue,
          alarmLevel,
        );

      const alarmNo = generateAlarmNo();
      const requiresAudit = REQUIRES_AUDIT_LEVELS.includes(alarmLevel);

      const alarm = await this.prisma.alarm.create({
        data: {
          alarmNo,
          deviceId,
          alarmLevel,
          alarmType,
          alarmTitle: title,
          alarmContent: content,
          metricName,
          metricValue,
          thresholdValue,
          status: AlarmStatus.PENDING,
          deduplicationKey,
          requiresAudit,
          mergedAlarmIds: [],
        },
      });

      await this.triggerNotification(alarm);

      return alarm;
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  private async updateExistingAlarm(alarmId: string, metricValue: number): Promise<Alarm> {
    return this.prisma.alarm.update({
      where: { id: alarmId },
      data: {
        occurCount: {
          increment: 1,
        },
        lastOccurTime: new Date(),
        metricValue,
      },
    });
  }

  private generateAlarmTitle(
    deviceName: string,
    metricName: string,
    alarmLevel: AlarmLevel,
  ): string {
    const levelText = this.getLevelText(alarmLevel);
    return `${deviceName} ${metricName} ${levelText}告警`;
  }

  private generateAlarmContent(
    deviceName: string,
    metricName: string,
    metricValue: number,
    thresholdValue: number,
    alarmLevel: AlarmLevel,
  ): string {
    const levelText = this.getLevelText(alarmLevel);
    const compareText = metricValue > thresholdValue ? '高于' : '低于';
    return `设备[${deviceName}]指标[${metricName}]当前值为${metricValue}，${compareText}${levelText}阈值${thresholdValue}，请及时处理。`;
  }

  private getLevelText(alarmLevel: AlarmLevel): string {
    const levelMap: Record<AlarmLevel, string> = {
      [AlarmLevel.CRITICAL]: '严重',
      [AlarmLevel.MAJOR]: '重要',
      [AlarmLevel.MINOR]: '次要',
      [AlarmLevel.WARNING]: '预警',
    };
    return levelMap[alarmLevel];
  }

  private async triggerNotification(alarm: Alarm): Promise<void> {
    if (!this.notificationService) {
      return;
    }

    try {
      await this.notificationService.sendAlarmNotification({
        alarmId: alarm.id,
        alarmNo: alarm.alarmNo,
        deviceId: alarm.deviceId,
        alarmLevel: alarm.alarmLevel,
        alarmTitle: alarm.alarmTitle,
        alarmContent: alarm.alarmContent,
        firstOccurTime: alarm.firstOccurTime,
      });
    } catch (error) {
      this.logger.error(`发送告警通知失败: ${error.message}`, error.stack);
    }
  }

  async getAlarmById(id: string): Promise<Alarm> {
    const alarm = await this.prisma.alarm.findUnique({
      where: { id },
      include: {
        device: {
          select: {
            deviceName: true,
            deviceCode: true,
          },
        },
        audits: {
          orderBy: {
            auditTime: 'desc',
          },
          take: 5,
        },
      },
    });

    if (!alarm) {
      throw new NotFoundException('告警不存在');
    }

    return alarm;
  }

  async getAlarmList(queryDto: QueryAlarmDto): Promise<PaginatedResult<Alarm>> {
    const {
      page,
      pageSize,
      skip,
      take,
      alarmLevel,
      status,
      deviceId,
      alarmType,
      alarmNo,
      occurTimeRange,
    } = queryDto;

    const where: Prisma.AlarmWhereInput = {};

    if (alarmLevel) {
      where.alarmLevel = alarmLevel;
    }

    if (status) {
      where.status = status;
    }

    if (deviceId) {
      where.deviceId = deviceId;
    }

    if (alarmType) {
      where.alarmType = alarmType;
    }

    if (alarmNo) {
      where.alarmNo = {
        contains: alarmNo,
      };
    }

    if (occurTimeRange?.startTime || occurTimeRange?.endTime) {
      where.firstOccurTime = {};
      if (occurTimeRange.startTime) {
        where.firstOccurTime.gte = occurTimeRange.startTime;
      }
      if (occurTimeRange.endTime) {
        where.firstOccurTime.lte = occurTimeRange.endTime;
      }
    }

    const [list, total] = await Promise.all([
      this.prisma.alarm.findMany({
        where,
        skip,
        take,
        orderBy: {
          firstOccurTime: 'desc',
        },
        include: {
          device: {
            select: {
              deviceName: true,
              deviceCode: true,
            },
          },
        },
      }),
      this.prisma.alarm.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async acknowledgeAlarm(id: string, user: CurrentUserPayload): Promise<Alarm> {
    const alarm = await this.getAlarmById(id);

    if (alarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('已关闭的告警无法确认');
    }

    if (alarm.status === AlarmStatus.ESCALATED) {
      throw new BusinessException('已升级的告警无法确认');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        status: AlarmStatus.ACKNOWLEDGED,
        ackAt: new Date(),
        ackBy: user.id,
      },
    });
  }

  async processAlarm(id: string, _user: CurrentUserPayload): Promise<Alarm> {
    const alarm = await this.getAlarmById(id);

    if (alarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('已关闭的告警无法处理');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        status: AlarmStatus.PROCESSING,
      },
    });
  }

  async closeAlarm(id: string, closeDto: CloseAlarmDto, user: CurrentUserPayload): Promise<Alarm> {
    const alarm = await this.getAlarmById(id);

    if (alarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('告警已关闭');
    }

    if (alarm.requiresAudit) {
      return this.prisma.alarm.update({
        where: { id },
        data: {
          status: AlarmStatus.PROCESSING,
          closeReason: closeDto.closeReason,
        },
      });
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        status: AlarmStatus.CLOSED,
        closeAt: new Date(),
        closeBy: user.id,
        closeReason: closeDto.closeReason,
        auditPassed: true,
      },
    });
  }

  async escalateAlarm(id: string, _user: CurrentUserPayload): Promise<Alarm> {
    const alarm = await this.getAlarmById(id);

    if (alarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('已关闭的告警无法升级');
    }

    if (alarm.status === AlarmStatus.ESCALATED) {
      throw new BusinessException('告警已升级');
    }

    return this.prisma.alarm.update({
      where: { id },
      data: {
        status: AlarmStatus.ESCALATED,
      },
    });
  }

  async mergeAlarms(mergeDto: MergeAlarmsDto, user: CurrentUserPayload): Promise<Alarm> {
    const { mainAlarmId, alarmIds } = mergeDto;

    if (alarmIds.includes(mainAlarmId)) {
      throw new BusinessException('主告警不能合并到自身');
    }

    const mainAlarm = await this.getAlarmById(mainAlarmId);

    if (mainAlarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('主告警已关闭，无法合并');
    }

    const alarmsToMerge = await this.prisma.alarm.findMany({
      where: {
        id: {
          in: alarmIds,
        },
        deviceId: mainAlarm.deviceId,
        status: {
          not: AlarmStatus.CLOSED,
        },
      },
    });

    if (alarmsToMerge.length !== alarmIds.length) {
      throw new BusinessException('部分告警不存在或状态不允许合并');
    }

    const mergedIds = [...new Set([...mainAlarm.mergedAlarmIds, ...alarmIds])];
    const totalOccurCount = alarmsToMerge.reduce(
      (sum, a) => sum + a.occurCount,
      mainAlarm.occurCount,
    );
    const earliestOccurTime = alarmsToMerge.reduce(
      (earliest, a) => (a.firstOccurTime < earliest ? a.firstOccurTime : earliest),
      mainAlarm.firstOccurTime,
    );
    const latestOccurTime = alarmsToMerge.reduce(
      (latest, a) => (a.lastOccurTime > latest ? a.lastOccurTime : latest),
      mainAlarm.lastOccurTime,
    );

    const updatedMainAlarm = await this.prisma.alarm.update({
      where: { id: mainAlarmId },
      data: {
        mergedAlarmIds: mergedIds,
        occurCount: totalOccurCount,
        firstOccurTime: earliestOccurTime,
        lastOccurTime: latestOccurTime,
      },
    });

    await this.prisma.alarm.updateMany({
      where: {
        id: {
          in: alarmIds,
        },
      },
      data: {
        status: AlarmStatus.CLOSED,
        closeAt: new Date(),
        closeBy: user.id,
        closeReason: `已合并到告警 ${mainAlarm.alarmNo}`,
      },
    });

    return updatedMainAlarm;
  }

  async getMergeableAlarms(queryDto: QueryMergeableAlarmsDto): Promise<PaginatedResult<Alarm>> {
    const { page, pageSize, skip, take, deviceId, metricName, alarmLevel } = queryDto;

    const where: Prisma.AlarmWhereInput = {
      deviceId,
      status: {
        in: [AlarmStatus.PENDING, AlarmStatus.PROCESSING, AlarmStatus.ACKNOWLEDGED],
      },
    };

    if (metricName) {
      where.metricName = metricName;
    }

    if (alarmLevel) {
      where.alarmLevel = alarmLevel;
    }

    const [list, total] = await Promise.all([
      this.prisma.alarm.findMany({
        where,
        skip,
        take,
        orderBy: {
          firstOccurTime: 'desc',
        },
        include: {
          device: {
            select: {
              deviceName: true,
              deviceCode: true,
            },
          },
        },
      }),
      this.prisma.alarm.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  @Cron(CronExpression.EVERY_HOUR)
  async checkEscalationTimeout(): Promise<void> {
    this.logger.log('开始检查超时未处理的告警');

    const cutoffTime = dayjs().subtract(ALARM_ESCALATION_TIMEOUT, 'millisecond').toDate();

    const alarmsToEscalate = await this.prisma.alarm.findMany({
      where: {
        status: {
          in: [AlarmStatus.PENDING, AlarmStatus.ACKNOWLEDGED],
        },
        firstOccurTime: {
          lte: cutoffTime,
        },
      },
    });

    if (alarmsToEscalate.length > 0) {
      await this.prisma.alarm.updateMany({
        where: {
          id: {
            in: alarmsToEscalate.map((a) => a.id),
          },
        },
        data: {
          status: AlarmStatus.ESCALATED,
        },
      });

      this.logger.log(`自动升级 ${alarmsToEscalate.length} 条超时未处理的告警`);
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanupClosedAlarms(): Promise<void> {
    this.logger.log('开始清理过期的已关闭告警');

    const cutoffTime = dayjs().subtract(ALARM_CLEANUP_DAYS, 'day').toDate();

    const result = await this.prisma.alarm.deleteMany({
      where: {
        status: AlarmStatus.CLOSED,
        closeAt: {
          lte: cutoffTime,
        },
      },
    });

    this.logger.log(`清理了 ${result.count} 条超过 ${ALARM_CLEANUP_DAYS} 天的已关闭告警`);
  }
}
