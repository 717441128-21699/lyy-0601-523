import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { AlarmLevel, WorkorderStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class CreateWorkorderDto {
  @ApiProperty({ description: '工单标题', example: '1号站水压异常处置' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ description: '工单描述', example: '水压持续低于阈值，需要现场排查' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  description: string;

  @ApiProperty({ description: '优先级', enum: AlarmLevel, example: AlarmLevel.CRITICAL })
  @IsNotEmpty()
  @IsEnum(AlarmLevel)
  priority: AlarmLevel;

  @ApiProperty({ description: '工单类型', example: '设备维修' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  type: string;

  @ApiPropertyOptional({
    description: '关联告警ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  alarmId?: string;

  @ApiPropertyOptional({
    description: '关联设备ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({
    description: '指派处理人ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  assignedToId?: string;

  @ApiPropertyOptional({ description: '预计完成时间', example: '2024-01-01T12:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expectedFinishTime?: Date;
}

export class AssignWorkorderDto {
  @ApiProperty({ description: '处理人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  assignedToId: string;

  @ApiPropertyOptional({ description: '预计完成时间', example: '2024-01-01T12:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expectedFinishTime?: Date;

  @ApiPropertyOptional({ description: '备注', example: '请尽快处理' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  remark?: string;
}

export class ReassignWorkorderDto {
  @ApiProperty({ description: '新处理人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  assignedToId: string;

  @ApiPropertyOptional({ description: '备注', example: '改派原因：原处理人请假' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  remark?: string;
}

export class ProcessWorkorderDto {
  @ApiProperty({ description: '处理备注', example: '已更换阀门，水压恢复正常' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  remark: string;

  @ApiPropertyOptional({
    description: '附件URL列表',
    type: [String],
    example: ['https://example.com/photo1.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachmentUrls?: string[];
}

export class CompleteWorkorderDto {
  @ApiProperty({ description: '完成备注', example: '问题已解决，设备运行正常' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(2000)
  remark: string;

  @ApiPropertyOptional({
    description: '附件URL列表',
    type: [String],
    example: ['https://example.com/report.pdf'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachmentUrls?: string[];
}

export class CloseWorkorderDto {
  @ApiProperty({ description: '关闭备注', example: '工单已归档' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(500)
  remark: string;
}

export class QueryWorkorderDto extends PaginationDto {
  @ApiPropertyOptional({ description: '创建时间范围' })
  @Type(() => DateRangeDto)
  dateRange?: DateRangeDto;
  @ApiPropertyOptional({ description: '工单状态', enum: WorkorderStatus })
  @IsOptional()
  @IsEnum(WorkorderStatus)
  status?: WorkorderStatus;

  @ApiPropertyOptional({ description: '优先级', enum: AlarmLevel })
  @IsOptional()
  @IsEnum(AlarmLevel)
  priority?: AlarmLevel;

  @ApiPropertyOptional({ description: '创建人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  createdById?: string;

  @ApiPropertyOptional({ description: '处理人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  assignedToId?: string;

  @ApiPropertyOptional({ description: '关键词搜索（标题/描述）', example: '水压' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

export class WorkorderIdParamDto {
  @ApiProperty({ description: '工单ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}
