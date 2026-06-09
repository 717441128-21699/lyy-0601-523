import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationDto } from '@common/dto/pagination.dto';

export class CreateContactDto {
  @ApiProperty({ description: '联系人姓名', example: '张三' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  name: string;

  @ApiProperty({ description: '联系电话', example: '13800138000' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  phone: string;

  @ApiProperty({ description: '所属部门', example: '运维部' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  department: string;

  @ApiProperty({ description: '职位', example: '运维工程师' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  position: string;

  @ApiPropertyOptional({ description: '是否值班状态', default: false, example: false })
  @IsOptional()
  @IsBoolean()
  isOnCall?: boolean;

  @ApiPropertyOptional({ description: '优先级，数值越小优先级越高', default: 0, example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional({ description: '描述', example: '负责供水系统应急处理' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateContactDto {
  @ApiPropertyOptional({ description: '联系人姓名', example: '张三' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  name?: string;

  @ApiPropertyOptional({ description: '联系电话', example: '13800138000' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ description: '所属部门', example: '运维部' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;

  @ApiPropertyOptional({ description: '职位', example: '运维工程师' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  position?: string;

  @ApiPropertyOptional({ description: '是否值班状态', default: false, example: false })
  @IsOptional()
  @IsBoolean()
  isOnCall?: boolean;

  @ApiPropertyOptional({ description: '优先级，数值越小优先级越高', default: 0, example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional({ description: '描述', example: '负责供水系统应急处理' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class QueryContactDto extends PaginationDto {
  @ApiPropertyOptional({ description: '部门', example: '运维部' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ description: '是否值班状态', example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isOnCall?: boolean;

  @ApiPropertyOptional({ description: '优先级', example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional({ description: '姓名模糊查询', example: '张' })
  @IsOptional()
  @IsString()
  name?: string;
}

export class ContactIdParamDto {
  @ApiProperty({ description: '联系人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}

export class SetOnCallDto {
  @ApiProperty({ description: '是否值班', example: true })
  @IsNotEmpty()
  @IsBoolean()
  isOnCall: boolean;
}
