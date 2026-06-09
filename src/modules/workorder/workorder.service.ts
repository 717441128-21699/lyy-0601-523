import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@common/prisma/prisma.service';
import { Workorder, WorkorderStatus, AlarmStatus, UserRole } from '@prisma/client';
import {
  AssignWorkorderDto,
  CloseWorkorderDto,
  CompleteWorkorderDto,
  CreateWorkorderDto,
  ProcessWorkorderDto,
  QueryWorkorderDto,
  ReassignWorkorderDto,
} from './dto/workorder.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { generateWorkorderNo } from '@common/utils/generator.utils';
import { BusinessException, NotFoundException } from '@common/exceptions/business.exception';
import { WorkorderLogService } from './workorder-log.service';
import { NOTIFICATION_SERVICE } from '@common/tokens';
import { NotificationService } from '@modules/notification/notification.service';

@Injectable()
export class WorkorderService {
  private readonly logger = new Logger(WorkorderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workorderLogService: WorkorderLogService,
    @Inject(NOTIFICATION_SERVICE)
    private readonly notificationService: NotificationService,
  ) {}

  async createWorkorder(
    createWorkorderDto: CreateWorkorderDto,
    createdById: string,
  ): Promise<Workorder> {
    const workorderNo = generateWorkorderNo();

    return this.prisma.transaction(async (prisma) => {
      const workorder = await prisma.workorder.create({
        data: {
          ...createWorkorderDto,
          workorderNo,
          createdById,
          status: WorkorderStatus.PENDING,
        },
      });

      if (createWorkorderDto.alarmId) {
        await this.updateAlarmStatus(createWorkorderDto.alarmId, AlarmStatus.PROCESSING);
      }

      await this.workorderLogService.createLog(
        workorder.id,
        createdById,
        'CREATE',
        '创建工单',
        undefined,
        WorkorderStatus.PENDING,
      );

      if (createWorkorderDto.assignedToId) {
        const assignedUser = await prisma.user.findUnique({
          where: { id: createWorkorderDto.assignedToId },
          select: { realName: true },
        });

        try {
          await this.notificationService.sendWorkorderAssignNotification({
            workorderId: workorder.id,
            workorderNo: workorder.workorderNo,
            title: workorder.title,
            description: workorder.description,
            priority: workorder.priority,
            assignedToId: createWorkorderDto.assignedToId,
            assignedToName: assignedUser?.realName || '',
          });
        } catch (error) {
          this.logger.error(`发送工单创建通知失败: ${error.message}`);
        }
      }

      return workorder;
    });
  }

  async getWorkorderList(query: QueryWorkorderDto): Promise<PaginatedResult<Workorder>> {
    const {
      page = 1,
      pageSize = 20,
      status,
      priority,
      createdById,
      assignedToId,
      dateRange,
      keyword,
    } = query;
    const skip = query.skip;
    const take = query.take;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (createdById) {
      where.createdById = createdById;
    }

    if (assignedToId) {
      where.assignedToId = assignedToId;
    }

    if (dateRange?.startTime) {
      where.createdAt = {
        ...where.createdAt,
        gte: dateRange.startTime,
      };
    }

    if (dateRange?.endTime) {
      where.createdAt = {
        ...where.createdAt,
        lte: dateRange.endTime,
      };
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [list, total] = await Promise.all([
      this.prisma.workorder.findMany({
        where,
        skip,
        take,
        include: {
          createdBy: {
            select: {
              id: true,
              username: true,
              realName: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              username: true,
              realName: true,
            },
          },
          device: {
            select: {
              id: true,
              deviceName: true,
              deviceCode: true,
            },
          },
          alarm: {
            select: {
              id: true,
              alarmNo: true,
              alarmTitle: true,
              alarmLevel: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workorder.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async getWorkorderDetail(id: string): Promise<any> {
    const workorder = await this.prisma.workorder.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            realName: true,
            phone: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            username: true,
            realName: true,
            phone: true,
          },
        },
        device: {
          select: {
            id: true,
            deviceName: true,
            deviceCode: true,
            deviceType: true,
            address: true,
          },
        },
        alarm: {
          select: {
            id: true,
            alarmNo: true,
            alarmTitle: true,
            alarmLevel: true,
            alarmContent: true,
            status: true,
          },
        },
        logs: {
          include: {
            operator: {
              select: {
                id: true,
                username: true,
                realName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    return workorder;
  }

  async getWorkorderById(id: string): Promise<any> {
    return this.getWorkorderDetail(id);
  }

  async assignWorkorder(
    id: string,
    dto: AssignWorkorderDto,
    operatorId: string,
  ): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    this.validateWorkorderStatusTransition(workorder.status, WorkorderStatus.ASSIGNED);

    const assignedUser = await this.prisma.user.findUnique({
      where: { id: dto.assignedToId },
      select: { realName: true },
    });

    if (!assignedUser) {
      throw new NotFoundException('处理人不存在');
    }

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        assignedToId: dto.assignedToId,
        assignedAt: new Date(),
        expectedFinishTime: dto.expectedFinishTime,
        status: WorkorderStatus.ASSIGNED,
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'ASSIGN',
      dto.remark || '派发工单',
      workorder.status,
      WorkorderStatus.ASSIGNED,
    );

    try {
      await this.notificationService.sendWorkorderAssignNotification({
        workorderId: id,
        workorderNo: workorder.workorderNo,
        title: workorder.title,
        description: workorder.description,
        priority: workorder.priority,
        assignedToId: dto.assignedToId,
        assignedToName: assignedUser.realName,
      });
    } catch (error) {
      this.logger.error(`发送工单派发通知失败: ${error.message}`);
    }

    return updatedWorkorder;
  }

  async reassignWorkorder(
    id: string,
    dto: ReassignWorkorderDto,
    operatorId: string,
  ): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    const newAssignedUser = await this.prisma.user.findUnique({
      where: { id: dto.assignedToId },
      select: { realName: true },
    });

    if (!newAssignedUser) {
      throw new NotFoundException('新处理人不存在');
    }

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        assignedToId: dto.assignedToId,
        assignedAt: new Date(),
        status: WorkorderStatus.ASSIGNED,
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'REASSIGN',
      dto.remark || '改派工单',
      workorder.status,
      WorkorderStatus.ASSIGNED,
    );

    try {
      await this.notificationService.sendWorkorderAssignNotification({
        workorderId: id,
        workorderNo: workorder.workorderNo,
        title: workorder.title,
        description: workorder.description,
        priority: workorder.priority,
        assignedToId: dto.assignedToId,
        assignedToName: newAssignedUser.realName,
      });
    } catch (error) {
      this.logger.error(`发送工单改派通知失败: ${error.message}`);
    }

    return updatedWorkorder;
  }

  async acceptWorkorder(id: string, operatorId: string): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    this.validateWorkorderStatusTransition(workorder.status, WorkorderStatus.PROCESSING);

    if (workorder.assignedToId !== operatorId) {
      throw new BusinessException('只有指定处理人可以接单');
    }

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        status: WorkorderStatus.PROCESSING,
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'ACCEPT',
      '接单开始处理',
      workorder.status,
      WorkorderStatus.PROCESSING,
    );

    return updatedWorkorder;
  }

  async processWorkorder(
    id: string,
    dto: ProcessWorkorderDto,
    operatorId: string,
  ): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    if (workorder.status !== WorkorderStatus.PROCESSING) {
      throw new BusinessException('只有处理中的工单可以提交处理回执');
    }

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'PROCESS',
      dto.remark,
      workorder.status,
      workorder.status,
      dto.attachmentUrls || [],
    );

    return workorder;
  }

  async completeWorkorder(
    id: string,
    dto: CompleteWorkorderDto,
    operatorId: string,
  ): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    this.validateWorkorderStatusTransition(workorder.status, WorkorderStatus.COMPLETED);

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        status: WorkorderStatus.COMPLETED,
        actualFinishTime: new Date(),
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'COMPLETE',
      dto.remark,
      workorder.status,
      WorkorderStatus.COMPLETED,
      dto.attachmentUrls || [],
    );

    if (workorder.alarmId) {
      try {
        await this.updateAlarmStatus(workorder.alarmId, AlarmStatus.CLOSED);
      } catch (error) {
        this.logger.error(`关闭关联告警失败: ${error.message}`);
      }
    }

    return updatedWorkorder;
  }

  async closeWorkorder(id: string, dto: CloseWorkorderDto, operatorId: string): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    this.validateWorkorderStatusTransition(workorder.status, WorkorderStatus.CLOSED);

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        status: WorkorderStatus.CLOSED,
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'CLOSE',
      dto.remark,
      workorder.status,
      WorkorderStatus.CLOSED,
    );

    return updatedWorkorder;
  }

  async escalateWorkorder(id: string, operatorId: string): Promise<Workorder> {
    const workorder = await this.prisma.workorder.findUnique({ where: { id } });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    const updatedWorkorder = await this.prisma.workorder.update({
      where: { id },
      data: {
        status: WorkorderStatus.ESCALATED,
        escalated: true,
        escalatedAt: new Date(),
        escalateLevel: {
          increment: 1,
        },
      },
    });

    await this.workorderLogService.createLog(
      id,
      operatorId,
      'ESCALATE',
      '工单升级',
      workorder.status,
      WorkorderStatus.ESCALATED,
    );

    if (workorder.alarmId) {
      try {
        await this.updateAlarmStatus(workorder.alarmId, AlarmStatus.ESCALATED);
      } catch (error) {
        this.logger.error(`更新关联告警状态失败: ${error.message}`);
      }
    }

    try {
      const admins = await this.prisma.user.findMany({
        where: {
          role: {
            in: [UserRole.ADMIN, UserRole.DISPATCHER],
          },
          isActive: true,
        },
        select: { id: true, realName: true },
      });

      for (const admin of admins) {
        await this.notificationService.sendWorkorderAssignNotification({
          workorderId: id,
          workorderNo: workorder.workorderNo,
          title: `【升级】${workorder.title}`,
          description: workorder.description,
          priority: workorder.priority,
          assignedToId: admin.id,
          assignedToName: admin.realName,
        });
      }
    } catch (error) {
      this.logger.error(`发送工单升级通知失败: ${error.message}`);
    }

    return updatedWorkorder;
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async checkTimeoutWorkorders(): Promise<void> {
    this.logger.log('开始检查超时工单');

    const now = new Date();
    const timeoutWorkorders = await this.prisma.workorder.findMany({
      where: {
        status: {
          in: [WorkorderStatus.ASSIGNED, WorkorderStatus.PROCESSING],
        },
        expectedFinishTime: {
          lte: now,
        },
        actualFinishTime: null,
        escalated: false,
      },
    });

    this.logger.log(`发现 ${timeoutWorkorders.length} 个超时工单`);

    for (const workorder of timeoutWorkorders) {
      try {
        await this.escalateWorkorder(workorder.id, 'system');

        try {
          await this.notificationService.sendWorkorderTimeoutNotification(workorder.id);
        } catch (error) {
          this.logger.error(
            `发送工单超时通知失败: workorderId=${workorder.id}, error=${error.message}`,
          );
        }

        this.logger.log(
          `工单已自动升级: workorderId=${workorder.id}, workorderNo=${workorder.workorderNo}`,
        );
      } catch (error) {
        this.logger.error(
          `自动升级超时工单失败: workorderId=${workorder.id}, error=${error.message}`,
        );
      }
    }

    this.logger.log('超时工单检查完成');
  }

  private async updateAlarmStatus(alarmId: string, status: AlarmStatus): Promise<void> {
    await this.prisma.alarm.update({
      where: { id: alarmId },
      data: {
        status,
        ...(status === AlarmStatus.CLOSED
          ? { closeAt: new Date(), closeReason: '关联工单已完成' }
          : {}),
        ...(status === AlarmStatus.ESCALATED ? { ackAt: new Date() } : {}),
      },
    });
  }

  private validateWorkorderStatusTransition(
    currentStatus: WorkorderStatus,
    targetStatus: WorkorderStatus,
  ): void {
    const validTransitions: Record<WorkorderStatus, WorkorderStatus[]> = {
      [WorkorderStatus.PENDING]: [
        WorkorderStatus.ASSIGNED,
        WorkorderStatus.ESCALATED,
        WorkorderStatus.CLOSED,
      ],
      [WorkorderStatus.ASSIGNED]: [
        WorkorderStatus.PROCESSING,
        WorkorderStatus.ESCALATED,
        WorkorderStatus.CLOSED,
      ],
      [WorkorderStatus.PROCESSING]: [
        WorkorderStatus.COMPLETED,
        WorkorderStatus.ESCALATED,
        WorkorderStatus.CLOSED,
      ],
      [WorkorderStatus.COMPLETED]: [WorkorderStatus.CLOSED, WorkorderStatus.ESCALATED],
      [WorkorderStatus.CLOSED]: [],
      [WorkorderStatus.ESCALATED]: [
        WorkorderStatus.PROCESSING,
        WorkorderStatus.COMPLETED,
        WorkorderStatus.CLOSED,
      ],
      [WorkorderStatus.EXPIRED]: [],
    };

    const allowedTransitions = validTransitions[currentStatus] || [];

    if (!allowedTransitions.includes(targetStatus)) {
      throw new BusinessException(`不合法的状态流转: ${currentStatus} -> ${targetStatus}`);
    }
  }
}
