import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { AlarmAudit, AlarmStatus, Prisma, UserRole } from '@prisma/client';
import { AuditAlarmDto, QueryAlarmAuditDto } from './dto/audit.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import {
  ForbiddenException,
  NotFoundException,
  BusinessException,
} from '@common/exceptions/business.exception';
import { CurrentUserPayload } from '@common/decorators/current-user.decorator';

@Injectable()
export class AlarmAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async auditAlarm(
    alarmId: string,
    auditDto: AuditAlarmDto,
    user: CurrentUserPayload,
  ): Promise<AlarmAudit> {
    this.checkAuditPermission(user);

    const alarm = await this.prisma.alarm.findUnique({
      where: { id: alarmId },
    });

    if (!alarm) {
      throw new NotFoundException('告警不存在');
    }

    if (alarm.status === AlarmStatus.CLOSED) {
      throw new BusinessException('告警已关闭，无需审核');
    }

    if (!alarm.requiresAudit) {
      throw new BusinessException('该告警无需审核');
    }

    return this.prisma.$transaction(async (tx) => {
      const audit = await tx.alarmAudit.create({
        data: {
          alarmId,
          auditorId: user.id,
          auditResult: auditDto.auditResult,
          auditOpinion: auditDto.auditOpinion,
          auditTime: new Date(),
        },
      });

      if (auditDto.auditResult) {
        await tx.alarm.update({
          where: { id: alarmId },
          data: {
            status: AlarmStatus.CLOSED,
            closeAt: new Date(),
            closeBy: user.id,
            auditPassed: true,
          },
        });
      } else {
        await tx.alarm.update({
          where: { id: alarmId },
          data: {
            status: AlarmStatus.PROCESSING,
            closeReason: null,
            auditPassed: false,
          },
        });
      }

      return audit;
    });
  }

  async getAuditById(id: string): Promise<AlarmAudit> {
    const audit = await this.prisma.alarmAudit.findUnique({
      where: { id },
      include: {
        alarm: {
          select: {
            alarmNo: true,
            alarmTitle: true,
            alarmLevel: true,
            status: true,
          },
        },
        auditor: {
          select: {
            username: true,
            realName: true,
          },
        },
      },
    });

    if (!audit) {
      throw new NotFoundException('审核记录不存在');
    }

    return audit;
  }

  async getAuditList(queryDto: QueryAlarmAuditDto): Promise<PaginatedResult<AlarmAudit>> {
    const {
      page,
      pageSize,
      skip,
      take,
      alarmId,
      auditorId,
      auditResult,
      alarmLevel,
      alarmStatus,
      auditTimeRange,
    } = queryDto;

    const where: Prisma.AlarmAuditWhereInput = {};

    if (alarmId) {
      where.alarmId = alarmId;
    }

    if (auditorId) {
      where.auditorId = auditorId;
    }

    if (auditResult !== undefined) {
      where.auditResult = auditResult;
    }

    if (alarmLevel || alarmStatus) {
      where.alarm = {};
      if (alarmLevel) {
        where.alarm.alarmLevel = alarmLevel;
      }
      if (alarmStatus) {
        where.alarm.status = alarmStatus;
      }
    }

    if (auditTimeRange?.startTime || auditTimeRange?.endTime) {
      where.auditTime = {};
      if (auditTimeRange.startTime) {
        where.auditTime.gte = auditTimeRange.startTime;
      }
      if (auditTimeRange.endTime) {
        where.auditTime.lte = auditTimeRange.endTime;
      }
    }

    const [list, total] = await Promise.all([
      this.prisma.alarmAudit.findMany({
        where,
        skip,
        take,
        orderBy: {
          auditTime: 'desc',
        },
        include: {
          alarm: {
            select: {
              alarmNo: true,
              alarmTitle: true,
              alarmLevel: true,
              status: true,
            },
          },
          auditor: {
            select: {
              username: true,
              realName: true,
            },
          },
        },
      }),
      this.prisma.alarmAudit.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async getAuditsByAlarmId(alarmId: string): Promise<AlarmAudit[]> {
    return this.prisma.alarmAudit.findMany({
      where: { alarmId },
      orderBy: {
        auditTime: 'desc',
      },
      include: {
        auditor: {
          select: {
            username: true,
            realName: true,
          },
        },
      },
    });
  }

  private checkAuditPermission(user: CurrentUserPayload): void {
    const allowedRoles = [UserRole.ADMIN, UserRole.DISPATCHER];
    if (!allowedRoles.includes(user.role as any)) {
      throw new ForbiddenException('只有管理员和调度员可以审核告警');
    }
  }
}
