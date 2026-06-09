import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsEnum,
  IsArray,
  IsNumber,
  ValidateNested,
  IsNotEmpty,
} from 'class-validator';
import { DeviceType, DeviceStatus } from '@prisma/client';
import { DateRangeDto } from '@common/dto/date-range.dto';

export enum Granularity {
  MIN_1 = '1min',
  MIN_5 = '5min',
  MIN_15 = '15min',
  HOUR_1 = '1hour',
  DAY_1 = '1day',
}

export enum AggregateFunction {
  AVG = 'avg',
  MAX = 'max',
  MIN = 'min',
  FIRST = 'first',
  LAST = 'last',
}

export class BoundsDto {
  @ApiProperty({ description: '最小经度', example: 116.3 })
  @IsNumber()
  minLng: number;

  @ApiProperty({ description: '最小纬度', example: 39.8 })
  @IsNumber()
  minLat: number;

  @ApiProperty({ description: '最大经度', example: 116.5 })
  @IsNumber()
  maxLng: number;

  @ApiProperty({ description: '最大纬度', example: 40.0 })
  @IsNumber()
  maxLat: number;
}

export class MapPointQueryDto {
  @ApiPropertyOptional({ description: '地图矩形范围', type: BoundsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BoundsDto)
  bounds?: BoundsDto;

  @ApiPropertyOptional({ description: '设备类型', enum: DeviceType })
  @IsOptional()
  @IsEnum(DeviceType)
  deviceType?: DeviceType;

  @ApiPropertyOptional({ description: '设备状态', enum: DeviceStatus })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;
}

export class HistoryQueryDto extends DateRangeDto {
  @ApiProperty({ description: '设备ID', example: 'uuid-xxx' })
  @IsString()
  @IsNotEmpty()
  deviceId: string;

  @ApiProperty({ description: '指标名称', example: 'waterPressure' })
  @IsString()
  @IsNotEmpty()
  metricName: string;

  @ApiPropertyOptional({
    description: '时间粒度',
    enum: Granularity,
    example: Granularity.MIN_15,
  })
  @IsOptional()
  @IsEnum(Granularity)
  granularity?: Granularity;

  @ApiPropertyOptional({
    description: '聚合函数',
    enum: AggregateFunction,
    example: AggregateFunction.AVG,
  })
  @IsOptional()
  @IsEnum(AggregateFunction)
  aggregateFunction?: AggregateFunction;
}

export class RealtimeQueryDto {
  @ApiPropertyOptional({ description: '设备ID列表', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deviceIds?: string[];
}

export class MapPointResponseDto {
  @ApiProperty({ description: '设备ID' })
  id: string;

  @ApiProperty({ description: '设备编码' })
  deviceCode: string;

  @ApiProperty({ description: '设备名称' })
  deviceName: string;

  @ApiProperty({ description: '设备类型', enum: DeviceType })
  deviceType: DeviceType;

  @ApiProperty({ description: '设备状态', enum: DeviceStatus })
  status: DeviceStatus;

  @ApiProperty({ description: '经度' })
  longitude: number;

  @ApiProperty({ description: '纬度' })
  latitude: number;

  @ApiPropertyOptional({ description: '地址' })
  address?: string;

  @ApiPropertyOptional({ description: '最后上报时间' })
  lastReportAt?: Date;
}

export class HistoryDataPointDto {
  @ApiProperty({ description: '时间戳' })
  timestamp: Date;

  @ApiProperty({ description: '聚合值' })
  value: number;
}

export class HistoryResponseDto {
  @ApiProperty({ description: '设备ID' })
  deviceId: string;

  @ApiProperty({ description: '指标名称' })
  metricName: string;

  @ApiProperty({ description: '单位' })
  unit: string;

  @ApiProperty({ description: '时间粒度', enum: Granularity })
  granularity: Granularity;

  @ApiProperty({ description: '聚合函数', enum: AggregateFunction })
  aggregateFunction: AggregateFunction;

  @ApiProperty({ description: '数据点列表', type: [HistoryDataPointDto] })
  data: HistoryDataPointDto[];
}

export class RealtimeDataDto {
  @ApiProperty({ description: '设备ID' })
  deviceId: string;

  @ApiProperty({ description: '设备编码' })
  deviceCode: string;

  @ApiProperty({ description: '设备名称' })
  deviceName: string;

  @ApiProperty({ description: '设备类型', enum: DeviceType })
  deviceType: DeviceType;

  @ApiProperty({ description: '设备状态', enum: DeviceStatus })
  status: DeviceStatus;

  @ApiProperty({
    description: '最新上报时间，"暂未上报" 表示无数据',
    oneOf: [
      { type: 'string', format: 'date-time' },
      { type: 'string', example: '暂未上报' },
    ],
  })
  reportTime: Date | string;

  @ApiProperty({ description: '指标数据，无数据时为空对象', type: 'object' })
  metrics: Record<string, { value: number; unit: string; isAbnormal: boolean }>;

  @ApiProperty({ description: '是否有上报数据' })
  hasData: boolean;
}

export class DeviceStatusStatsDto {
  @ApiProperty({ description: '设备状态', enum: DeviceStatus })
  status: DeviceStatus;

  @ApiProperty({ description: '设备数量' })
  count: number;
}
