import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, IsEnum } from 'class-validator';
import { AlarmLevel, AlarmStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class AuditAlarmDto {
  @ApiProperty({ description: '审核结果', example: true })
  @IsNotEmpty()
  @IsBoolean()
  auditResult: boolean;

  @ApiPropertyOptional({ description: '审核意见', example: '审核通过，同意关闭' })
  @IsOptional()
  @IsString()
  auditOpinion?: string;
}

export class AlarmAuditIdParamDto {
  @ApiProperty({ description: '审核记录ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class QueryAlarmAuditDto extends PaginationDto {
  @ApiPropertyOptional({ description: '告警ID' })
  @IsOptional()
  @IsUUID()
  alarmId?: string;

  @ApiPropertyOptional({ description: '审核人ID' })
  @IsOptional()
  @IsUUID()
  auditorId?: string;

  @ApiPropertyOptional({ description: '审核结果' })
  @IsOptional()
  @IsBoolean()
  auditResult?: boolean;

  @ApiPropertyOptional({ description: '告警级别', enum: AlarmLevel })
  @IsOptional()
  @IsEnum(AlarmLevel)
  alarmLevel?: AlarmLevel;

  @ApiPropertyOptional({ description: '告警状态', enum: AlarmStatus })
  @IsOptional()
  @IsEnum(AlarmStatus)
  alarmStatus?: AlarmStatus;

  @ApiPropertyOptional({ description: '审核时间范围', type: DateRangeDto })
  @IsOptional()
  @Type(() => DateRangeDto)
  auditTimeRange?: DateRangeDto;
}
