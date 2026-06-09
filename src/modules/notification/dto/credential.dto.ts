import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsUUID,
  IsIP,
} from 'class-validator';
import { CredentialStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';

export class CreateCredentialDto {
  @ApiProperty({ description: '应用名称', example: '第三方数据对接系统' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  appName: string;

  @ApiPropertyOptional({ description: '描述', example: '用于对接第三方数据平台' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: '允许的IP白名单',
    type: [String],
    example: ['192.168.1.1', '10.0.0.0/24'],
  })
  @IsOptional()
  @IsArray()
  @IsIP('4', { each: true })
  allowedIps?: string[];

  @ApiPropertyOptional({
    description: '权限列表',
    type: [String],
    example: ['alarm:read', 'device:read'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional({ description: '过期时间' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;
}

export class UpdateCredentialDto {
  @ApiPropertyOptional({ description: '应用名称', example: '第三方数据对接系统' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  appName?: string;

  @ApiPropertyOptional({ description: '描述', example: '用于对接第三方数据平台' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: '允许的IP白名单',
    type: [String],
    example: ['192.168.1.1', '10.0.0.0/24'],
  })
  @IsOptional()
  @IsArray()
  @IsIP('4', { each: true })
  allowedIps?: string[];

  @ApiPropertyOptional({
    description: '权限列表',
    type: [String],
    example: ['alarm:read', 'device:read'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional({ description: '过期时间' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;
}

export class QueryCredentialDto extends PaginationDto {
  @ApiPropertyOptional({ description: '凭证状态', enum: CredentialStatus })
  @IsOptional()
  @IsEnum(CredentialStatus)
  status?: CredentialStatus;
}

export class CredentialIdParamDto {
  @ApiProperty({ description: '凭证ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class VerifyCredentialDto {
  @ApiProperty({ description: '应用ID', example: 'APP2XYZ7K9M' })
  @IsNotEmpty()
  @IsString()
  appId: string;

  @ApiProperty({ description: '应用密钥', example: 'ABCDEFGHIJKLMNOP1234567890' })
  @IsNotEmpty()
  @IsString()
  appSecret: string;

  @ApiPropertyOptional({ description: '请求IP地址', example: '192.168.1.100' })
  @IsOptional()
  @IsIP('4')
  ip?: string;
}

export class VerifySignatureDto {
  @ApiProperty({ description: '应用ID', example: 'APP2XYZ7K9M' })
  @IsNotEmpty()
  @IsString()
  appId: string;

  @ApiProperty({ description: '请求时间戳', example: '1717209600000' })
  @IsNotEmpty()
  @IsString()
  timestamp: string;

  @ApiProperty({ description: '请求随机数', example: 'abc123def456' })
  @IsNotEmpty()
  @IsString()
  nonce: string;

  @ApiProperty({ description: 'HMAC-SHA256 签名', example: 'a1b2c3d4e5f6...' })
  @IsNotEmpty()
  @IsString()
  signature: string;

  @ApiPropertyOptional({ description: '请求IP地址', example: '192.168.1.100' })
  @IsOptional()
  @IsIP('4')
  ip?: string;

  @ApiPropertyOptional({ description: '请求体（用于签名验证）', example: '{"key":"value"}' })
  @IsOptional()
  @IsString()
  body?: string;
}
