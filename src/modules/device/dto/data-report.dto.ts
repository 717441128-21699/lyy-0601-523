import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { AlarmLevel } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';

export class DataReportDto {
  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  deviceId: string;

  @ApiProperty({ description: '指标名称', example: 'waterPressure' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  metricName: string;

  @ApiProperty({ description: '指标值', example: 0.75 })
  @IsNotEmpty()
  @IsNumber()
  metricValue: number;

  @ApiProperty({ description: '单位', example: 'MPa' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  unit: string;

  @ApiPropertyOptional({ description: '上报时间', example: '2024-01-01T12:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  reportTime?: Date;

  @ApiPropertyOptional({
    description: '原始数据(JSON格式)',
    example: '{"battery": 85, "signal": "strong"}',
  })
  @IsOptional()
  rawData?: any;
}

export class BatchDataReportDto {
  @ApiProperty({ description: '批量上报数据列表', type: [DataReportDto] })
  @IsNotEmpty()
  data: DataReportDto[];
}

export class DataReportQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({ description: '指标名称', example: 'waterPressure' })
  @IsOptional()
  @IsString()
  metricName?: string;

  @ApiPropertyOptional({ description: '是否异常', example: true })
  @IsOptional()
  isAbnormal?: boolean;

  @ApiPropertyOptional({ description: '告警级别', enum: AlarmLevel })
  @IsOptional()
  @IsEnum(AlarmLevel)
  alarmLevel?: AlarmLevel;

  @ApiPropertyOptional({ description: '开始时间', example: '2024-01-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  startTime?: Date;

  @ApiPropertyOptional({ description: '结束时间', example: '2024-01-31T23:59:59Z' })
  @IsOptional()
  @Type(() => Date)
  endTime?: Date;
}

export class DataReportIdParamDto {
  @ApiProperty({ description: '数据上报记录ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}
