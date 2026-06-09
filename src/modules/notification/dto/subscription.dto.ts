import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ArrayNotEmpty,
} from 'class-validator';
import { AlarmLevel, NotificationChannel } from '@prisma/client';

export class CreateSubscriptionDto {
  @ApiProperty({
    description: '订阅的告警级别',
    enum: AlarmLevel,
    type: [AlarmLevel],
    example: [AlarmLevel.CRITICAL, AlarmLevel.MAJOR],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(AlarmLevel, { each: true })
  alarmLevel: AlarmLevel[];

  @ApiProperty({
    description: '订阅的告警类型',
    type: [String],
    example: ['threshold_exceed', 'device_offline'],
  })
  @IsArray()
  alarmTypes: string[];

  @ApiProperty({
    description: '订阅的设备ID列表',
    type: [String],
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  deviceIds: string[];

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

  @ApiPropertyOptional({ description: '是否启用', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class UpdateSubscriptionDto {
  @ApiPropertyOptional({
    description: '订阅的告警级别',
    enum: AlarmLevel,
    type: [AlarmLevel],
    example: [AlarmLevel.CRITICAL, AlarmLevel.MAJOR],
  })
  @IsOptional()
  @IsArray()
  @IsEnum(AlarmLevel, { each: true })
  alarmLevel?: AlarmLevel[];

  @ApiPropertyOptional({
    description: '订阅的告警类型',
    type: [String],
    example: ['threshold_exceed', 'device_offline'],
  })
  @IsOptional()
  @IsArray()
  alarmTypes?: string[];

  @ApiPropertyOptional({
    description: '订阅的设备ID列表',
    type: [String],
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  deviceIds?: string[];

  @ApiPropertyOptional({
    description: '通知渠道',
    enum: NotificationChannel,
    type: [NotificationChannel],
    example: [NotificationChannel.SMS, NotificationChannel.APP],
  })
  @IsOptional()
  @IsArray()
  @IsEnum(NotificationChannel, { each: true })
  channels?: NotificationChannel[];

  @ApiPropertyOptional({ description: '是否启用', default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class SubscriptionIdParamDto {
  @ApiProperty({ description: '订阅ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class ToggleSubscriptionDto {
  @ApiProperty({ description: '是否启用', example: true })
  @IsNotEmpty()
  @IsBoolean()
  enabled: boolean;
}

export class MatchSubscriptionDto {
  @ApiProperty({ description: '告警级别', enum: AlarmLevel, example: AlarmLevel.CRITICAL })
  @IsNotEmpty()
  @IsEnum(AlarmLevel)
  alarmLevel: AlarmLevel;

  @ApiProperty({ description: '告警类型', example: 'threshold_exceed' })
  @IsNotEmpty()
  alarmType: string;

  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  deviceId: string;
}
