import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { DutyShift } from '@prisma/client';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class CreateRosterDto {
  @ApiProperty({ description: '值班日期', example: '2024-01-01T00:00:00Z' })
  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  dutyDate: Date;

  @ApiProperty({ description: '班次', enum: DutyShift, example: DutyShift.MORNING })
  @IsNotEmpty()
  @IsEnum(DutyShift)
  shift: DutyShift;

  @ApiProperty({ description: '值班人员ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({ description: '是否备班', default: false, example: false })
  @IsOptional()
  @IsBoolean()
  isBackup?: boolean;

  @ApiPropertyOptional({ description: '备注', example: '白班值班' })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class UpdateRosterDto {
  @ApiPropertyOptional({ description: '值班日期', example: '2024-01-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dutyDate?: Date;

  @ApiPropertyOptional({ description: '班次', enum: DutyShift, example: DutyShift.MORNING })
  @IsOptional()
  @IsEnum(DutyShift)
  shift?: DutyShift;

  @ApiPropertyOptional({
    description: '值班人员ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ description: '是否备班', default: false, example: false })
  @IsOptional()
  @IsBoolean()
  isBackup?: boolean;

  @ApiPropertyOptional({ description: '备注', example: '白班值班' })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class BatchCreateRosterDto {
  @ApiProperty({ description: '开始日期', example: '2024-01-01T00:00:00Z' })
  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  startDate: Date;

  @ApiProperty({ description: '结束日期', example: '2024-01-31T23:59:59Z' })
  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  endDate: Date;

  @ApiProperty({
    description: '班次列表',
    enum: DutyShift,
    isArray: true,
    example: [DutyShift.MORNING, DutyShift.AFTERNOON],
  })
  @IsNotEmpty()
  @IsArray()
  @IsEnum(DutyShift, { each: true })
  shifts: DutyShift[];

  @ApiProperty({
    description: '用户ID列表',
    isArray: true,
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
  })
  @IsNotEmpty()
  @IsArray()
  @IsUUID('4', { each: true })
  userIds: string[];

  @ApiPropertyOptional({ description: '是否包含周末', default: true, example: true })
  @IsOptional()
  @IsBoolean()
  includeWeekends?: boolean;
}

export class QueryRosterDto extends DateRangeDto {
  @ApiPropertyOptional({
    description: '值班人员ID',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ description: '班次', enum: DutyShift })
  @IsOptional()
  @IsEnum(DutyShift)
  shift?: DutyShift;
}

export class RosterIdParamDto {
  @ApiProperty({ description: '排班ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class DateParamDto {
  @ApiProperty({ description: '日期', example: '2024-01-01T00:00:00Z' })
  @IsNotEmpty()
  @Type(() => Date)
  @IsDate()
  date: Date;
}

export class MatchContactDto {
  @ApiPropertyOptional({ description: '部门', example: '运维部' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ description: '指定时间', example: '2024-01-01T12:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  time?: Date;
}
