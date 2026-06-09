import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkorderLogService } from './workorder-log.service';
import { QueryWorkorderLogDto, WorkorderLogIdParamDto } from './dto/log.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { WorkorderLog } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';

@ApiTags('处置工单')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('workorder-logs')
export class WorkorderLogController {
  constructor(private readonly workorderLogService: WorkorderLogService) {}

  @Get(':id')
  @ApiOperation({ summary: '获取工单日志详情' })
  async getLogById(@Param() param: WorkorderLogIdParamDto): Promise<WorkorderLog> {
    return this.workorderLogService.getLogById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取工单日志列表（支持筛选、分页）' })
  async getLogList(
    @Query() queryDto: QueryWorkorderLogDto,
  ): Promise<PaginatedResult<WorkorderLog>> {
    return this.workorderLogService.getLogList(queryDto);
  }

  @Get('workorder/:workorderId')
  @ApiOperation({ summary: '获取指定工单的所有处理日志' })
  async getLogsByWorkorderId(@Param('workorderId') workorderId: string): Promise<WorkorderLog[]> {
    return this.workorderLogService.getLogsByWorkorderId(workorderId);
  }
}
