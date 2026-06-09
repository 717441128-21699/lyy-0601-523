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
import { DeviceStatus, DeviceType } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';

export class CreateDeviceDto {
  @ApiProperty({ description: '设备编码', example: 'WP001' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  deviceCode: string;

  @ApiProperty({ description: '设备名称', example: '1号水压监测站' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  deviceName: string;

  @ApiProperty({ description: '设备类型', enum: DeviceType, example: DeviceType.WATER_PRESSURE })
  @IsNotEmpty()
  @IsEnum(DeviceType)
  deviceType: DeviceType;

  @ApiPropertyOptional({
    description: '设备状态',
    enum: DeviceStatus,
    default: DeviceStatus.ONLINE,
  })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;

  @ApiPropertyOptional({ description: '经度', example: 116.397 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ description: '纬度', example: 39.908 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ description: '安装地址', example: '北京市朝阳区xxx路' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: '安装日期', example: '2024-01-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  installationDate?: Date;

  @ApiPropertyOptional({ description: '生产厂商', example: '华为技术有限公司' })
  @IsOptional()
  @IsString()
  manufacturer?: string;

  @ApiPropertyOptional({ description: '设备型号', example: 'WP-2000' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ description: '设备描述', example: '主干管水压监测设备' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDeviceDto {
  @ApiPropertyOptional({ description: '设备名称', example: '1号水压监测站' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;

  @ApiPropertyOptional({
    description: '设备类型',
    enum: DeviceType,
    example: DeviceType.WATER_PRESSURE,
  })
  @IsOptional()
  @IsEnum(DeviceType)
  deviceType?: DeviceType;

  @ApiPropertyOptional({
    description: '设备状态',
    enum: DeviceStatus,
    example: DeviceStatus.ONLINE,
  })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;

  @ApiPropertyOptional({ description: '经度', example: 116.397 })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ description: '纬度', example: 39.908 })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ description: '安装地址', example: '北京市朝阳区xxx路' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: '安装日期', example: '2024-01-01T00:00:00Z' })
  @IsOptional()
  @Type(() => Date)
  installationDate?: Date;

  @ApiPropertyOptional({ description: '生产厂商', example: '华为技术有限公司' })
  @IsOptional()
  @IsString()
  manufacturer?: string;

  @ApiPropertyOptional({ description: '设备型号', example: 'WP-2000' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ description: '设备描述', example: '主干管水压监测设备' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '是否启用', example: true })
  @IsOptional()
  isActive?: boolean;
}

export class QueryDeviceDto extends PaginationDto {
  @ApiPropertyOptional({ description: '设备类型', enum: DeviceType })
  @IsOptional()
  @IsEnum(DeviceType)
  deviceType?: DeviceType;

  @ApiPropertyOptional({ description: '设备状态', enum: DeviceStatus })
  @IsOptional()
  @IsEnum(DeviceStatus)
  status?: DeviceStatus;

  @ApiPropertyOptional({ description: '设备编码模糊查询', example: 'WP' })
  @IsOptional()
  @IsString()
  deviceCode?: string;

  @ApiPropertyOptional({ description: '设备名称模糊查询', example: '水压' })
  @IsOptional()
  @IsString()
  deviceName?: string;
}

export class DeviceIdParamDto {
  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}
