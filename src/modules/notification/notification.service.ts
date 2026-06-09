import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '@common/prisma/prisma.service';
import { RedisService } from '@common/redis/redis.service';
import { Notification, NotificationChannel, NotificationStatus, UserRole } from '@prisma/client';
import {
  SendNotificationDto,
  QueryNotificationDto,
  SendSmsDto,
  SendAppMessageDto,
  MarkReadDto,
} from './dto/notification.dto';
import {
  NOTIFICATION_QUEUE_KEY,
  MAX_RETRY_COUNT,
  NOTIFICATION_RETRY_CRON,
  NotificationQueueMessage,
  SendNotificationParams,
  AlarmNotificationData,
  WorkorderNotificationData,
  MatchSubscriptionParams,
  EmergencySmsParams,
} from './types/notification.types';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import { SmsService } from './sms.service';
import { AppMessageService } from './app-message.service';
import { SubscriptionService } from './subscription.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationService.name);
  private isProcessingQueue = false;
  private queueProcessorTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly smsService: SmsService,
    private readonly appMessageService: AppMessageService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  onModuleInit() {
    this.startQueueProcessor();
  }

  onModuleDestroy() {
    if (this.queueProcessorTimer) {
      clearTimeout(this.queueProcessorTimer);
    }
  }

  private startQueueProcessor() {
    this.processQueue().catch((err) => {
      this.logger.error(`队列处理器启动失败: ${err.message}`);
    });
  }

  private async processQueue() {
    try {
      if (!this.isProcessingQueue) {
        this.isProcessingQueue = true;
        while (true) {
          const message = await this.redisService.brpop(NOTIFICATION_QUEUE_KEY, 5);
          if (message) {
            const [, value] = message;
            await this.handleQueueMessage(value);
          }
        }
      }
    } catch (error) {
      this.logger.error(`队列处理异常: ${error.message}`, error.stack);
    } finally {
      this.isProcessingQueue = false;
      this.queueProcessorTimer = setTimeout(() => this.processQueue(), 5000);
    }
  }

  private async handleQueueMessage(messageStr: string) {
    try {
      const message: NotificationQueueMessage = JSON.parse(messageStr);
      this.logger.log(
        `处理通知队列消息: notificationId=${message.notificationId}, channel=${message.channel}`,
      );

      await this.sendNotificationByChannel(message);
    } catch (error) {
      this.logger.error(`处理队列消息失败: ${error.message}`, error.stack);
    }
  }

  private async sendNotificationByChannel(message: NotificationQueueMessage) {
    const { notificationId, userId, channel, title, content, retryCount, phoneNumber } = message;

    try {
      let success = false;

      switch (channel) {
        case NotificationChannel.SMS:
          success = await this.sendSmsNotification(userId, title, content, phoneNumber);
          break;
        case NotificationChannel.APP:
          success = await this.sendAppNotification(userId, title, content);
          break;
        case NotificationChannel.EMAIL:
          success = await this.sendEmailNotification(userId, title, content);
          break;
        case NotificationChannel.WECHAT:
          success = await this.sendWechatNotification(userId, title, content);
          break;
        default:
          throw new BusinessException(`不支持的通知渠道: ${channel}`);
      }

      if (success) {
        await this.prisma.notification.update({
          where: { id: notificationId },
          data: {
            status: NotificationStatus.SENT,
            sentAt: new Date(),
          },
        });
        this.logger.log(`通知发送成功: notificationId=${notificationId}, channel=${channel}`);
      } else {
        throw new BusinessException('通知发送失败');
      }
    } catch (error) {
      this.logger.error(`通知发送失败: notificationId=${notificationId}, error=${error.message}`);

      const newRetryCount = retryCount + 1;
      if (newRetryCount < MAX_RETRY_COUNT) {
        await this.prisma.notification.update({
          where: { id: notificationId },
          data: {
            status: NotificationStatus.FAILED,
            retryCount: newRetryCount,
            errorMessage: error.message,
          },
        });

        const retryMessage: NotificationQueueMessage = {
          ...message,
          retryCount: newRetryCount,
        };
        await this.redisService.lpush(NOTIFICATION_QUEUE_KEY, JSON.stringify(retryMessage));
        this.logger.log(
          `通知已加入重试队列: notificationId=${notificationId}, retryCount=${newRetryCount}`,
        );
      } else {
        await this.prisma.notification.update({
          where: { id: notificationId },
          data: {
            status: NotificationStatus.FAILED,
            retryCount: newRetryCount,
            errorMessage: `${error.message}，已达最大重试次数`,
          },
        });
        this.logger.warn(`通知已达最大重试次数: notificationId=${notificationId}`);
      }
    }
  }

  private async sendSmsNotification(
    userId: string | undefined,
    title: string,
    content: string,
    phoneNumber?: string,
  ): Promise<boolean> {
    let phone: string | undefined = phoneNumber;
    let name: string | undefined;

    if (!phone && userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { phone: true, realName: true },
      });
      phone = user?.phone;
      name = user?.realName;
    }

    if (!phone) {
      this.logger.warn(`短信通知缺少手机号，无法发送`);
      return false;
    }

    return this.smsService.sendSms({
      phoneNumbers: [phone],
      templateId: 'DEFAULT_NOTIFICATION',
      templateParams: {
        name: name || '应急联系人',
        title,
        content,
      },
    });
  }

  private async sendAppNotification(
    userId: string | undefined,
    title: string,
    content: string,
  ): Promise<boolean> {
    if (!userId) {
      this.logger.warn('应用消息通知缺少用户ID');
      return false;
    }

    return this.appMessageService.sendAppMessage({
      userIds: [userId],
      title,
      content,
    });
  }

  private async sendEmailNotification(
    userId: string | undefined,
    title: string,
    _content: string,
  ): Promise<boolean> {
    if (!userId) {
      this.logger.warn('邮件通知缺少用户ID');
      return false;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, realName: true },
    });

    if (!user || !user.email) {
      this.logger.warn(`用户 ${userId} 没有邮箱，无法发送邮件`);
      return false;
    }

    this.logger.log(`[EMAIL Mock] 发送邮件 - 收件人: ${user.email}, 标题: ${title}`);
    return true;
  }

  private async sendWechatNotification(
    userId: string | undefined,
    title: string,
    _content: string,
  ): Promise<boolean> {
    if (!userId) {
      this.logger.warn('微信通知缺少用户ID');
      return false;
    }

    this.logger.log(`[WECHAT Mock] 发送微信消息 - 用户ID: ${userId}, 标题: ${title}`);
    return true;
  }

  async sendNotification(params: SendNotificationParams): Promise<Notification[]> {
    const { userIds, channels, title, content, alarmId, workorderId } = params;

    if (!userIds || userIds.length === 0) {
      throw new BusinessException('接收用户列表不能为空');
    }

    const notifications: Notification[] = [];

    for (const userId of userIds) {
      for (const channel of channels) {
        const notification = await this.prisma.notification.create({
          data: {
            userId,
            channel,
            title,
            content,
            alarmId,
            workorderId,
            status: NotificationStatus.PENDING,
          },
        });

        const queueMessage: NotificationQueueMessage = {
          notificationId: notification.id,
          userId,
          channel,
          title,
          content,
          retryCount: 0,
        };

        await this.redisService.lpush(NOTIFICATION_QUEUE_KEY, JSON.stringify(queueMessage));
        notifications.push(notification);
      }
    }

    this.logger.log(`已创建 ${notifications.length} 条通知并加入队列`);
    return notifications;
  }

  async sendNotificationByDto(dto: SendNotificationDto): Promise<Notification[]> {
    return this.sendNotification({
      userIds: dto.userIds,
      channels: dto.channels,
      title: dto.title,
      content: dto.content,
      alarmId: dto.alarmId,
      workorderId: dto.workorderId,
    });
  }

  async batchSendNotification(
    notifications: SendNotificationDto[],
  ): Promise<{ total: number; success: number }> {
    let total = 0;
    let success = 0;

    for (const dto of notifications) {
      try {
        const result = await this.sendNotificationByDto(dto);
        total += result.length;
        success += result.length;
      } catch (error) {
        total += (dto.userIds?.length || 0) * dto.channels.length;
        this.logger.error(`批量发送通知失败: ${error.message}`);
      }
    }

    return { total, success };
  }

  async sendSms(smsDto: SendSmsDto): Promise<boolean> {
    return this.smsService.sendSms({
      phoneNumbers: smsDto.phoneNumbers,
      templateId: smsDto.templateId,
      templateParams: smsDto.templateParams,
      content: smsDto.content,
    });
  }

  async sendAppMessage(appMessageDto: SendAppMessageDto): Promise<boolean> {
    return this.appMessageService.sendAppMessage({
      userIds: appMessageDto.userIds,
      title: appMessageDto.title,
      content: appMessageDto.content,
      extra: appMessageDto.extra,
    });
  }

  async getNotificationById(id: string): Promise<Notification> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            realName: true,
            phone: true,
          },
        },
        alarm: {
          select: {
            id: true,
            alarmNo: true,
            alarmTitle: true,
          },
        },
        workorder: {
          select: {
            id: true,
            workorderNo: true,
            title: true,
          },
        },
      },
    });

    if (!notification) {
      throw new NotFoundException('通知不存在');
    }

    return notification;
  }

  async getNotificationList(
    queryDto: QueryNotificationDto,
    userId?: string,
  ): Promise<PaginatedResult<Notification>> {
    const { page, pageSize, skip, take, status, channel, timeRange } = queryDto;

    const where: Prisma.NotificationWhereInput = {};

    if (userId) {
      where.userId = userId;
    } else if (queryDto.userId) {
      where.userId = queryDto.userId;
    }

    if (status) {
      where.status = status;
    }

    if (channel) {
      where.channel = channel;
    }

    if (timeRange?.startTime || timeRange?.endTime) {
      where.createdAt = {};
      if (timeRange.startTime) {
        where.createdAt.gte = timeRange.startTime;
      }
      if (timeRange.endTime) {
        where.createdAt.lte = timeRange.endTime;
      }
    }

    const [list, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              realName: true,
            },
          },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async markAsRead(markReadDto: MarkReadDto, userId: string): Promise<{ count: number }> {
    const { notificationIds } = markReadDto;

    const result = await this.prisma.notification.updateMany({
      where: {
        id: {
          in: notificationIds,
        },
        userId,
        status: {
          not: NotificationStatus.READ,
        },
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });

    return { count: result.count };
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        status: {
          not: NotificationStatus.READ,
        },
      },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });

    return { count: result.count };
  }

  async retryNotification(notificationId: string): Promise<Notification> {
    const notification = await this.getNotificationById(notificationId);

    if (notification.status !== NotificationStatus.FAILED) {
      throw new BusinessException('只有失败状态的通知可以重试');
    }

    if (notification.retryCount >= MAX_RETRY_COUNT) {
      throw new BusinessException('已达最大重试次数');
    }

    await this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: NotificationStatus.PENDING,
        errorMessage: null,
      },
    });

    const queueMessage: NotificationQueueMessage = {
      notificationId: notification.id,
      userId: notification.userId || undefined,
      channel: notification.channel,
      title: notification.title,
      content: notification.content,
      retryCount: notification.retryCount,
    };

    await this.redisService.lpush(NOTIFICATION_QUEUE_KEY, JSON.stringify(queueMessage));

    return this.getNotificationById(notificationId);
  }

  async retryFailedNotifications(): Promise<{ retried: number }> {
    const failedNotifications = await this.prisma.notification.findMany({
      where: {
        status: NotificationStatus.FAILED,
        retryCount: {
          lt: MAX_RETRY_COUNT,
        },
      },
      take: 100,
    });

    let retried = 0;
    for (const notification of failedNotifications) {
      try {
        await this.retryNotification(notification.id);
        retried++;
      } catch (error) {
        this.logger.error(
          `重试通知失败: notificationId=${notification.id}, error=${error.message}`,
        );
      }
    }

    return { retried };
  }

  async sendAlarmNotification(data: AlarmNotificationData): Promise<void> {
    this.logger.log(`收到告警通知请求: alarmNo=${data.alarmNo}, level=${data.alarmLevel}`);

    const matchParams: MatchSubscriptionParams = {
      alarmLevel: data.alarmLevel,
      alarmType: 'threshold_exceed',
      deviceId: data.deviceId,
    };

    const subscribers = await this.subscriptionService.matchSubscriptions(matchParams);

    if (subscribers.length === 0) {
      this.logger.log(`没有匹配的订阅用户，跳过通知: alarmNo=${data.alarmNo}`);
      return;
    }

    for (const subscriber of subscribers) {
      await this.sendNotification({
        userIds: [subscriber.userId],
        channels: subscriber.channels,
        title: `【告警】${data.alarmTitle}`,
        content: `${data.alarmContent}\n告警编号: ${data.alarmNo}\n发生时间: ${data.firstOccurTime.toLocaleString()}`,
        alarmId: data.alarmId,
      });
    }

    this.logger.log(`告警通知已发送: alarmNo=${data.alarmNo}, 接收用户数=${subscribers.length}`);
  }

  async sendWorkorderAssignNotification(data: WorkorderNotificationData): Promise<void> {
    this.logger.log(
      `收到工单派发通知请求: workorderNo=${data.workorderNo}, 处理人=${data.assignedToName}`,
    );

    await this.sendNotification({
      userIds: [data.assignedToId],
      channels: [NotificationChannel.APP, NotificationChannel.SMS],
      title: `【工单】新工单待处理`,
      content: `工单编号: ${data.workorderNo}\n标题: ${data.title}\n优先级: ${data.priority}\n请及时处理！`,
      workorderId: data.workorderId,
    });

    this.logger.log(`工单派发通知已发送: workorderNo=${data.workorderNo}`);
  }

  async sendWorkorderTimeoutNotification(workorderId: string): Promise<void> {
    this.logger.log(`收到工单超时通知请求: workorderId=${workorderId}`);

    const workorder = await this.prisma.workorder.findUnique({
      where: { id: workorderId },
      include: {
        assignedTo: {
          select: {
            id: true,
            realName: true,
          },
        },
      },
    });

    if (!workorder) {
      throw new NotFoundException('工单不存在');
    }

    const userIds: string[] = [];
    if (workorder.assignedToId) {
      userIds.push(workorder.assignedToId);
    }

    const admins = await this.prisma.user.findMany({
      where: {
        role: UserRole.ADMIN,
        isActive: true,
      },
      select: { id: true },
    });
    userIds.push(...admins.map((u) => u.id));

    await this.sendNotification({
      userIds,
      channels: [NotificationChannel.APP, NotificationChannel.SMS],
      title: `【工单超时提醒】${workorder.title}`,
      content: `工单编号: ${workorder.workorderNo}\n处理人: ${workorder.assignedTo?.realName || '未分配'}\n状态: ${workorder.status}\n工单已超时，请尽快处理！`,
      workorderId,
    });

    this.logger.log(`工单超时通知已发送: workorderId=${workorderId}, 接收用户数=${userIds.length}`);
  }

  async sendAlarmEscalationNotification(alarmId: string): Promise<void> {
    this.logger.log(`收到告警升级通知请求: alarmId=${alarmId}`);

    const alarm = await this.prisma.alarm.findUnique({
      where: { id: alarmId },
    });

    if (!alarm) {
      throw new NotFoundException('告警不存在');
    }

    const dutyOfficers = await this.subscriptionService.getDutyOfficers();
    this.logger.log(`查询到值班人员: ${JSON.stringify(dutyOfficers)}`);

    const systemUsers = dutyOfficers.filter((o) => !o.isEmergencyContact);
    const emergencyContacts = dutyOfficers.filter((o) => o.isEmergencyContact);

    const title = `【告警升级】${alarm.alarmTitle}`;
    const content = `告警编号: ${alarm.alarmNo}\n告警级别: ${alarm.alarmLevel}\n告警内容: ${alarm.alarmContent}\n告警已升级，请上级领导关注处理！`;

    if (systemUsers.length > 0) {
      await this.sendNotification({
        userIds: systemUsers.map((u) => u.id),
        channels: [NotificationChannel.APP, NotificationChannel.SMS],
        title,
        content,
        alarmId,
      });
      this.logger.log(`已向 ${systemUsers.length} 名系统用户发送告警升级通知`);
    }

    if (emergencyContacts.length > 0) {
      const validContacts = emergencyContacts.filter((c) => c.phone);
      this.logger.log(
        `将向 ${validContacts.length} 名应急联系人发送短信: ${validContacts.map((c) => `${c.name}-${c.phone}`).join(', ')}`,
      );

      for (const contact of validContacts) {
        await this.sendEmergencySms({
          phoneNumbers: [contact.phone!],
          title,
          content,
          alarmId,
        });
      }
      this.logger.log(`已向 ${validContacts.length} 名应急联系人发送短信`);
    }

    if (dutyOfficers.length === 0) {
      const admins = await this.prisma.user.findMany({
        where: {
          role: UserRole.ADMIN,
          isActive: true,
        },
        select: { id: true },
      });
      if (admins.length > 0) {
        await this.sendNotification({
          userIds: admins.map((u) => u.id),
          channels: [NotificationChannel.APP, NotificationChannel.SMS],
          title,
          content,
          alarmId,
        });
        this.logger.log(`无值班人员，已向 ${admins.length} 名管理员发送告警升级通知`);
      }
    }

    this.logger.log(
      `告警升级通知处理完成: alarmId=${alarmId}, 系统用户: ${systemUsers.length}, 应急联系人: ${emergencyContacts.length}`,
    );
  }

  private async sendEmergencySms(params: EmergencySmsParams): Promise<void> {
    const { phoneNumbers, title, content, alarmId, workorderId } = params;

    for (const phone of phoneNumbers) {
      const notification = await this.prisma.notification.create({
        data: {
          userId: null,
          channel: NotificationChannel.SMS,
          title,
          content,
          alarmId,
          workorderId,
          status: NotificationStatus.PENDING,
        },
      });

      const queueMessage: NotificationQueueMessage = {
        notificationId: notification.id,
        phoneNumber: phone,
        channel: NotificationChannel.SMS,
        title,
        content,
        retryCount: 0,
      };

      await this.redisService.lpush(NOTIFICATION_QUEUE_KEY, JSON.stringify(queueMessage));
      this.logger.log(`应急短信已加入队列: phone=${phone}, notificationId=${notification.id}`);
    }
  }

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await this.prisma.notification.count({
      where: {
        userId,
        status: {
          in: [NotificationStatus.PENDING, NotificationStatus.SENT],
        },
      },
    });

    return { count };
  }

  @Cron(NOTIFICATION_RETRY_CRON)
  async scheduledRetryFailedNotifications(): Promise<void> {
    this.logger.log('开始定时重试失败的通知');
    const result = await this.retryFailedNotifications();
    this.logger.log(`定时重试完成，共重试 ${result.retried} 条通知`);
  }
}
