import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateDeviceThresholdDto {
  @ApiProperty({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  deviceId: string;

  @ApiProperty({ description: '指标名称', example: 'waterPressure' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  metricName: string;

  @ApiPropertyOptional({ description: '预警阈值下限', example: 0.1 })
  @IsOptional()
  @IsNumber()
  warningMin?: number;

  @ApiPropertyOptional({ description: '预警阈值上限', example: 0.6 })
  @IsOptional()
  @IsNumber()
  warningMax?: number;

  @ApiPropertyOptional({ description: '严重阈值下限', example: 0.05 })
  @IsOptional()
  @IsNumber()
  criticalMin?: number;

  @ApiPropertyOptional({ description: '严重阈值上限', example: 0.8 })
  @IsOptional()
  @IsNumber()
  criticalMax?: number;

  @ApiProperty({ description: '单位', example: 'MPa' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  unit: string;

  @ApiPropertyOptional({ description: '是否启用', example: true, default: true })
  @IsOptional()
  enabled?: boolean;

  @ApiPropertyOptional({ description: '描述', example: '水压正常范围0.1-0.6MPa' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDeviceThresholdDto {
  @ApiPropertyOptional({ description: '预警阈值下限', example: 0.1 })
  @IsOptional()
  @IsNumber()
  warningMin?: number;

  @ApiPropertyOptional({ description: '预警阈值上限', example: 0.6 })
  @IsOptional()
  @IsNumber()
  warningMax?: number;

  @ApiPropertyOptional({ description: '严重阈值下限', example: 0.05 })
  @IsOptional()
  @IsNumber()
  criticalMin?: number;

  @ApiPropertyOptional({ description: '严重阈值上限', example: 0.8 })
  @IsOptional()
  @IsNumber()
  criticalMax?: number;

  @ApiPropertyOptional({ description: '单位', example: 'MPa' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiPropertyOptional({ description: '是否启用', example: true })
  @IsOptional()
  enabled?: boolean;

  @ApiPropertyOptional({ description: '描述', example: '水压正常范围0.1-0.6MPa' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class ThresholdIdParamDto {
  @ApiProperty({ description: '阈值配置ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class DeviceThresholdQueryDto {
  @ApiPropertyOptional({ description: '设备ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  deviceId?: string;

  @ApiPropertyOptional({ description: '指标名称', example: 'waterPressure' })
  @IsOptional()
  @IsString()
  metricName?: string;
}
