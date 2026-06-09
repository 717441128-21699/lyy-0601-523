import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { DeviceType } from '@prisma/client';
import { ReportDimension, ExportType } from '../types/report.types';

export class ReportQueryDto {
  @ApiProperty({ description: '开始时间', example: '2024-01-01T00:00:00Z' })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  startTime: Date;

  @ApiProperty({ description: '结束时间', example: '2024-12-31T23:59:59Z' })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  endTime: Date;

  @ApiPropertyOptional({
    description: '统计维度',
    enum: ['day', 'week', 'month', 'year'],
    default: 'day',
  })
  @IsOptional()
  @IsEnum(['day', 'week', 'month', 'year'])
  dimension?: ReportDimension = 'day';

  @ApiPropertyOptional({ description: '设备类型', enum: DeviceType })
  @IsOptional()
  @IsEnum(DeviceType)
  deviceType?: DeviceType;

  @ApiPropertyOptional({ description: '部门', example: '运维部' })
  @IsOptional()
  @IsString()
  department?: string;
}

export class ExportQueryDto {
  @ApiProperty({ description: '开始时间', example: '2024-01-01T00:00:00Z' })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  startTime: Date;

  @ApiProperty({ description: '结束时间', example: '2024-12-31T23:59:59Z' })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  endTime: Date;

  @ApiPropertyOptional({ description: '导出类型', enum: ['alarm', 'workorder', 'device', 'event'] })
  @IsOptional()
  @IsEnum(['alarm', 'workorder', 'device', 'event'])
  type?: ExportType;
}
