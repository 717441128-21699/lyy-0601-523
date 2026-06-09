import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { Subscription, UserRole } from '@prisma/client';
import {
  CreateSubscriptionDto,
  UpdateSubscriptionDto,
  MatchSubscriptionDto,
} from './dto/subscription.dto';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import { MatchSubscriptionParams, MatchedSubscriber } from './types/notification.types';
import { CurrentUserPayload } from '@common/decorators/current-user.decorator';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createSubscription(
    createSubscriptionDto: CreateSubscriptionDto,
    userId: string,
  ): Promise<Subscription> {
    const { alarmLevel, alarmTypes, deviceIds, channels, enabled = true } = createSubscriptionDto;

    const existing = await this.prisma.subscription.findFirst({
      where: {
        userId,
        alarmLevel: {
          hasEvery: alarmLevel,
        },
        alarmTypes: {
          hasEvery: alarmTypes,
        },
        deviceIds: {
          hasEvery: deviceIds,
        },
        channels: {
          hasEvery: channels,
        },
      },
    });

    if (existing) {
      throw new BusinessException('相同的订阅配置已存在');
    }

    return this.prisma.subscription.create({
      data: {
        userId,
        alarmLevel,
        alarmTypes,
        deviceIds,
        channels,
        enabled,
      },
    });
  }

  async getSubscriptionById(id: string): Promise<Subscription> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            realName: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    if (!subscription) {
      throw new NotFoundException('订阅不存在');
    }

    return subscription;
  }

  async getUserSubscriptions(userId: string): Promise<Subscription[]> {
    return this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateSubscription(
    id: string,
    updateSubscriptionDto: UpdateSubscriptionDto,
    userId: string,
    user: CurrentUserPayload,
  ): Promise<Subscription> {
    const subscription = await this.getSubscriptionById(id);

    if (subscription.userId !== userId && user.role !== UserRole.ADMIN) {
      throw new BusinessException('无权限修改此订阅');
    }

    return this.prisma.subscription.update({
      where: { id },
      data: updateSubscriptionDto,
    });
  }

  async toggleSubscription(
    id: string,
    enabled: boolean,
    userId: string,
    user: CurrentUserPayload,
  ): Promise<Subscription> {
    const subscription = await this.getSubscriptionById(id);

    if (subscription.userId !== userId && user.role !== UserRole.ADMIN) {
      throw new BusinessException('无权限修改此订阅');
    }

    return this.prisma.subscription.update({
      where: { id },
      data: { enabled },
    });
  }

  async deleteSubscription(id: string, userId: string, user: CurrentUserPayload): Promise<void> {
    const subscription = await this.getSubscriptionById(id);

    if (subscription.userId !== userId && user.role !== UserRole.ADMIN) {
      throw new BusinessException('无权限删除此订阅');
    }

    await this.prisma.subscription.delete({ where: { id } });
  }

  async matchSubscriptions(params: MatchSubscriptionParams): Promise<MatchedSubscriber[]> {
    const { alarmLevel, alarmType, deviceId } = params;

    const subscriptions = await this.prisma.subscription.findMany({
      where: {
        enabled: true,
        alarmLevel: {
          has: alarmLevel,
        },
        AND: [
          {
            OR: [{ alarmTypes: { isEmpty: true } }, { alarmTypes: { has: alarmType } }],
          },
          {
            OR: [{ deviceIds: { isEmpty: true } }, { deviceIds: { has: deviceId } }],
          },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    const matchedSubscribers: MatchedSubscriber[] = subscriptions
      .filter((sub) => sub.user.isActive)
      .map((sub) => ({
        userId: sub.userId,
        channels: sub.channels,
      }));

    this.logger.log(
      `匹配订阅成功 - 告警级别: ${alarmLevel}, 告警类型: ${alarmType}, 设备: ${deviceId}, 匹配用户数: ${matchedSubscribers.length}`,
    );

    return matchedSubscribers;
  }

  async matchSubscriptionsByDto(dto: MatchSubscriptionDto): Promise<MatchedSubscriber[]> {
    return this.matchSubscriptions({
      alarmLevel: dto.alarmLevel,
      alarmType: dto.alarmType,
      deviceId: dto.deviceId,
    });
  }

  async getDutyOfficers(): Promise<
    Array<{ id: string; phone?: string; name: string; isEmergencyContact: boolean }>
  > {
    const now = new Date();
    const hour = now.getHours();

    let shift;
    if (hour >= 8 && hour < 16) {
      shift = 'MORNING';
    } else if (hour >= 16 && hour < 24) {
      shift = 'AFTERNOON';
    } else {
      shift = 'NIGHT';
    }

    const dutyDate = new Date(now);
    if (hour >= 0 && hour < 8) {
      dutyDate.setDate(dutyDate.getDate() - 1);
    }
    dutyDate.setHours(0, 0, 0, 0);

    const dutyRosters = await this.prisma.dutyRoster.findMany({
      where: {
        dutyDate,
        shift: shift as any,
        isBackup: false,
        user: {
          isActive: true,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            realName: true,
            phone: true,
          },
        },
      },
    });

    if (dutyRosters.length > 0) {
      return dutyRosters.map((roster) => ({
        id: roster.user.id,
        phone: roster.user.phone || undefined,
        name: roster.user.realName,
        isEmergencyContact: false,
      }));
    }

    const emergencyContacts = await this.prisma.dutyContact.findMany({
      where: {
        isOnCall: true,
      },
      orderBy: { priority: 'asc' },
      take: 3,
    });

    return emergencyContacts.map((contact) => ({
      id: contact.id,
      phone: contact.phone,
      name: contact.name,
      isEmergencyContact: true,
    }));
  }
}
