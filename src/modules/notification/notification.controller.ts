import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationService } from './notification.service';
import {
  SendNotificationDto,
  QueryNotificationDto,
  NotificationIdParamDto,
  BatchSendNotificationDto,
  SendSmsDto,
  SendAppMessageDto,
  MarkReadDto,
  RetryNotificationDto,
} from './dto/notification.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, Notification } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';

@ApiTags('通知订阅')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post('send')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '发送通知' })
  async sendNotification(@Body() dto: SendNotificationDto) {
    return this.notificationService.sendNotificationByDto(dto);
  }

  @Post('batch-send')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '批量发送通知' })
  async batchSendNotification(@Body() dto: BatchSendNotificationDto) {
    return this.notificationService.batchSendNotification(dto.notifications);
  }

  @Post('sms')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '发送短信' })
  async sendSms(@Body() dto: SendSmsDto) {
    return this.notificationService.sendSms(dto);
  }

  @Post('app-message')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '发送应用消息' })
  async sendAppMessage(@Body() dto: SendAppMessageDto) {
    return this.notificationService.sendAppMessage(dto);
  }

  @Get('unread-count')
  @ApiOperation({ summary: '获取当前用户未读通知数量' })
  async getUnreadCount(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationService.getUnreadCount(user.id);
  }

  @Get()
  @ApiOperation({ summary: '获取通知列表（支持筛选、分页）' })
  async getNotificationList(
    @Query() queryDto: QueryNotificationDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<PaginatedResult<Notification>> {
    const userId = user.role === UserRole.ADMIN ? undefined : user.id;
    return this.notificationService.getNotificationList(queryDto, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取通知详情' })
  async getNotificationById(@Param() param: NotificationIdParamDto) {
    return this.notificationService.getNotificationById(param.id);
  }

  @Put('mark-read')
  @ApiOperation({ summary: '标记通知为已读' })
  async markAsRead(@Body() dto: MarkReadDto, @CurrentUser() user: CurrentUserPayload) {
    return this.notificationService.markAsRead(dto, user.id);
  }

  @Put('mark-all-read')
  @ApiOperation({ summary: '标记所有通知为已读' })
  async markAllAsRead(@CurrentUser() user: CurrentUserPayload) {
    return this.notificationService.markAllAsRead(user.id);
  }

  @Post('retry')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '重试发送失败的通知' })
  async retryNotification(@Body() dto: RetryNotificationDto) {
    return this.notificationService.retryNotification(dto.notificationId);
  }

  @Post('retry-all')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '重试所有发送失败的通知' })
  async retryAllFailedNotifications() {
    return this.notificationService.retryFailedNotifications();
  }
}
