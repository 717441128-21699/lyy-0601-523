import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { WaterSupplyStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';
import { Point } from '../types/report.types';

export class PointDto {
  @ApiProperty({ description: '经度', example: 116.397 })
  @IsNumber()
  @IsNotEmpty()
  longitude: number;

  @ApiProperty({ description: '纬度', example: 39.908 })
  @IsNumber()
  @IsNotEmpty()
  latitude: number;
}

export class CreateWaterSupplyEventDto {
  @ApiProperty({ description: '事件类型', example: '水管爆裂' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  eventType: string;

  @ApiProperty({ description: '事件标题', example: '东城区主水管爆裂' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ description: '事件描述', example: '东城区主干道水管爆裂，导致大面积停水' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(1000)
  description: string;

  @ApiProperty({
    description: '影响范围多边形坐标点数组（至少3个点）',
    type: [PointDto],
    example: [
      { longitude: 116.397, latitude: 39.908 },
      { longitude: 116.4, latitude: 39.908 },
      { longitude: 116.4, latitude: 39.91 },
    ],
  })
  @IsArray()
  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => PointDto)
  affectedArea: Point[];

  @ApiPropertyOptional({ description: '影响地址', example: '东城区长安街沿线' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  affectedAddress?: string;

  @ApiPropertyOptional({ description: '影响人口', example: 5000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  affectedPopulation?: number;

  @ApiProperty({ description: '开始时间', example: '2024-01-01T10:00:00Z' })
  @IsDate()
  @Type(() => Date)
  @IsNotEmpty()
  startTime: Date;

  @ApiPropertyOptional({ description: '预计结束时间', example: '2024-01-01T18:00:00Z' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  estimatedEndTime?: Date;

  @ApiPropertyOptional({ description: '停水原因', example: '水管老化爆裂' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  cause?: string;

  @ApiPropertyOptional({ description: '采取措施', example: '紧急抢修，关闭相关阀门' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  measures?: string;
}

export class UpdateWaterSupplyEventDto {
  @ApiPropertyOptional({ description: '事件类型', example: '水管爆裂' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  eventType?: string;

  @ApiPropertyOptional({ description: '事件标题', example: '东城区主水管爆裂' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ description: '事件描述', example: '东城区主干道水管爆裂，导致大面积停水' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: '影响范围多边形坐标点数组（至少3个点）',
    type: [PointDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PointDto)
  affectedArea?: Point[];

  @ApiPropertyOptional({ description: '影响地址', example: '东城区长安街沿线' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  affectedAddress?: string;

  @ApiPropertyOptional({ description: '影响人口', example: 5000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  affectedPopulation?: number;

  @ApiPropertyOptional({ description: '开始时间', example: '2024-01-01T10:00:00Z' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  startTime?: Date;

  @ApiPropertyOptional({ description: '预计结束时间', example: '2024-01-01T18:00:00Z' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  estimatedEndTime?: Date;

  @ApiPropertyOptional({ description: '停水原因', example: '水管老化爆裂' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  cause?: string;

  @ApiPropertyOptional({ description: '采取措施', example: '紧急抢修，关闭相关阀门' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  measures?: string;

  @ApiPropertyOptional({ description: '事件状态', enum: WaterSupplyStatus })
  @IsOptional()
  @IsEnum(WaterSupplyStatus)
  status?: WaterSupplyStatus;
}

export class QueryEventDto extends PaginationDto {
  @ApiPropertyOptional({ description: '事件状态', enum: WaterSupplyStatus })
  @IsOptional()
  @IsEnum(WaterSupplyStatus)
  status?: WaterSupplyStatus;

  @ApiPropertyOptional({ description: '事件类型', example: '水管爆裂' })
  @IsOptional()
  @IsString()
  eventType?: string;

  @ApiPropertyOptional({ description: '时间范围', type: DateRangeDto })
  @IsOptional()
  @Type(() => DateRangeDto)
  timeRange?: DateRangeDto;
}

export class PointQueryDto {
  @ApiProperty({ description: '经度', example: 116.397, minimum: -180, maximum: 180 })
  @IsNumber()
  @IsNotEmpty()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiProperty({ description: '纬度', example: 39.908, minimum: -90, maximum: 90 })
  @IsNumber()
  @IsNotEmpty()
  @Min(-90)
  @Max(90)
  latitude: number;
}

export class EventIdParamDto {
  @ApiProperty({ description: '事件ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}
