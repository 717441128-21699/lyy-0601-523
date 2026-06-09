import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  IsArray,
  ArrayNotEmpty,
  MaxLength,
} from 'class-validator';
import { AlarmLevel, AlarmStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class CreateAlarmDto {
  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  deviceId: string;

  @ApiProperty({ description: '指标名称', example: 'waterPressure' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  metricName: string;

  @ApiProperty({ description: '告警级别', enum: AlarmLevel, example: AlarmLevel.CRITICAL })
  @IsNotEmpty()
  @IsEnum(AlarmLevel)
  alarmLevel: AlarmLevel;

  @ApiProperty({ description: '当前值', example: 0.15 })
  @IsNotEmpty()
  @IsNumber()
  metricValue: number;

  @ApiProperty({ description: '阈值', example: 0.2 })
  @IsNotEmpty()
  @IsNumber()
  thresholdValue: number;

  @ApiPropertyOptional({ description: '告警类型', example: 'threshold_exceed' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  alarmType?: string;

  @ApiPropertyOptional({ description: '告警标题', example: '水压过低告警' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  alarmTitle?: string;

  @ApiPropertyOptional({ description: '告警内容', example: '当前水压0.15MPa，低于阈值0.2MPa' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  alarmContent?: string;
}

export class QueryAlarmDto extends PaginationDto {
  @ApiPropertyOptional({ description: '告警级别', enum: AlarmLevel })
  @IsOptional()
  @IsEnum(AlarmLevel)
  alarmLevel?: AlarmLevel;

  @ApiPropertyOptional({ description: '告警状态', enum: AlarmStatus })
  @IsOptional()
  @IsEnum(AlarmStatus)
  status?: AlarmStatus;

  @ApiPropertyOptional({ description: '设备ID' })
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({ description: '告警类型', example: 'threshold_exceed' })
  @IsOptional()
  @IsString()
  alarmType?: string;

  @ApiPropertyOptional({ description: '告警编号模糊查询', example: 'ALM2024' })
  @IsOptional()
  @IsString()
  alarmNo?: string;

  @ApiPropertyOptional({ description: '发生时间范围', type: DateRangeDto })
  @IsOptional()
  @Type(() => DateRangeDto)
  occurTimeRange?: DateRangeDto;
}

export class AlarmIdParamDto {
  @ApiProperty({ description: '告警ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class CloseAlarmDto {
  @ApiProperty({ description: '关闭原因', example: '已修复设备故障' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(500)
  closeReason: string;
}

export class MergeAlarmsDto {
  @ApiProperty({ description: '主告警ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  mainAlarmId: string;

  @ApiProperty({
    description: '待合并的告警ID列表',
    type: [String],
    example: ['b1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID('4', { each: true })
  alarmIds: string[];
}

export class QueryMergeableAlarmsDto extends PaginationDto {
  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  deviceId: string;

  @ApiPropertyOptional({ description: '指标名称', example: 'waterPressure' })
  @IsOptional()
  @IsString()
  metricName?: string;

  @ApiPropertyOptional({ description: '告警级别', enum: AlarmLevel })
  @IsOptional()
  @IsEnum(AlarmLevel)
  alarmLevel?: AlarmLevel;
}
