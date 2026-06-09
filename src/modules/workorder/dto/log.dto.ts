import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { WorkorderStatus } from '@prisma/client';
import { PaginationDto } from '@common/dto/pagination.dto';
import { DateRangeDto } from '@common/dto/date-range.dto';

export class CreateWorkorderLogDto {
  @ApiProperty({ description: '工单ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  workorderId: string;

  @ApiProperty({ description: '操作类型', example: 'ASSIGN' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  action: string;

  @ApiPropertyOptional({ description: '备注', example: '派发给张三处理' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  remark?: string;

  @ApiPropertyOptional({ description: '变更前状态', enum: WorkorderStatus })
  @IsOptional()
  @IsEnum(WorkorderStatus)
  beforeStatus?: WorkorderStatus;

  @ApiPropertyOptional({ description: '变更后状态', enum: WorkorderStatus })
  @IsOptional()
  @IsEnum(WorkorderStatus)
  afterStatus?: WorkorderStatus;

  @ApiPropertyOptional({
    description: '附件URL列表',
    type: [String],
    example: ['https://example.com/photo.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachmentUrls?: string[];
}

export class QueryWorkorderLogDto extends PaginationDto {
  @ApiPropertyOptional({ description: '创建时间范围' })
  @Type(() => DateRangeDto)
  dateRange?: DateRangeDto;
  @ApiPropertyOptional({ description: '工单ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  workorderId?: string;

  @ApiPropertyOptional({ description: '操作人ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsOptional()
  @IsUUID()
  operatorId?: string;

  @ApiPropertyOptional({ description: '操作类型', example: 'ASSIGN' })
  @IsOptional()
  @IsString()
  action?: string;
}

export class WorkorderLogIdParamDto {
  @ApiProperty({ description: '日志ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @IsNotEmpty()
  @IsUUID()
  id: string;
}
