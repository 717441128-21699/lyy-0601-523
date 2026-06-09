import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ArrayNotEmpty,
} from 'class-validator';
import { NotificationChannel, NotificationStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class SendNotificationDto {
  @ApiPropertyOptional({
    description: '接收用户ID列表',
    type: [String],
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  userIds?: string[];

  @ApiProperty({
    description: '通知渠道',
    enum: NotificationChannel,
    type: [NotificationChannel],
    example: [NotificationChannel.SMS, NotificationChannel.APP],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(NotificationChannel, { each: true })
  channels: NotificationChannel[];

  @ApiProperty({ description: '通知标题', example: '告警通知' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ description: '通知内容', example: '设备水压异常，请及时处理' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(1000)
  content: string;

  @ApiPropertyOptional({
    description: '关联告警ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  alarmId?: string;

  @ApiPropertyOptional({
    description: '关联工单ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  workorderId?: string;
}

export class QueryNotificationDto extends PaginationDto {
  @ApiPropertyOptional({ description: '用户ID' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ description: '通知状态', enum: NotificationStatus })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @ApiPropertyOptional({ description: '通知渠道', enum: NotificationChannel })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel;

  @ApiPropertyOptional({ description: '创建时间范围', type: DateRangeDto })
  @IsOptional()
  @Type(() => DateRangeDto)
  timeRange?: DateRangeDto;
}

export class NotificationIdParamDto {
  @ApiProperty({ description: '通知ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class RetryNotificationDto {
  @ApiProperty({ description: '通知ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  notificationId: string;
}

export class BatchSendNotificationDto {
  @ApiProperty({
    description: '批量发送配置',
    type: [SendNotificationDto],
  })
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => SendNotificationDto)
  notifications: SendNotificationDto[];
}

export class SendSmsDto {
  @ApiProperty({
    description: '手机号列表',
    type: [String],
    example: ['13800138000', '13900139000'],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  phoneNumbers: string[];

  @ApiProperty({ description: '短信模板ID', example: 'SMS_TEMPLATE_001' })
  @IsNotEmpty()
  @IsString()
  templateId: string;

  @ApiPropertyOptional({
    description: '模板参数',
    type: Object,
    example: { code: '123456', minutes: '5' },
  })
  @IsOptional()
  templateParams?: Record<string, string>;

  @ApiPropertyOptional({ description: '短信内容（不使用模板时）', example: '您的验证码是123456' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  content?: string;
}

export class SendAppMessageDto {
  @ApiProperty({
    description: '接收用户ID列表',
    type: [String],
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  userIds: string[];

  @ApiProperty({ description: '消息标题', example: '新工单提醒' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ description: '消息内容', example: '您有一条新工单待处理' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(1000)
  content: string;

  @ApiPropertyOptional({
    description: '额外数据',
    type: Object,
    example: { workorderId: 'xxx', type: 'new_workorder' },
  })
  @IsOptional()
  extra?: Record<string, any>;
}

export class MarkReadDto {
  @ApiProperty({
    description: '通知ID列表',
    type: [String],
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  notificationIds: string[];
}
