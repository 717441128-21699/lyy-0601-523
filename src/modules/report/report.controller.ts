import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportService } from './report.service';
import { ReportQueryDto, ExportQueryDto } from './dto/report.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { Response } from 'express';
import {
  AlarmStatsResult,
  WorkorderStatsResult,
  DeviceStatsResult,
  DutyStatsResult,
} from './types/report.types';

@ApiTags('统计报表')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reports')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Get('alarms')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取告警统计报表' })
  async getAlarmStats(@Query() queryDto: ReportQueryDto): Promise<AlarmStatsResult> {
    return this.reportService.getAlarmStats(queryDto);
  }

  @Get('workorders')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取工单统计报表' })
  async getWorkorderStats(@Query() queryDto: ReportQueryDto): Promise<WorkorderStatsResult> {
    return this.reportService.getWorkorderStats(queryDto);
  }

  @Get('devices')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取设备运行统计报表' })
  async getDeviceStats(@Query() queryDto: ReportQueryDto): Promise<DeviceStatsResult> {
    return this.reportService.getDeviceStats(queryDto);
  }

  @Get('duty')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取值班统计报表' })
  async getDutyStats(@Query() queryDto: ReportQueryDto): Promise<DutyStatsResult> {
    return this.reportService.getDutyStats(queryDto);
  }

  @Get('export/alarms')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '导出告警列表Excel' })
  async exportAlarms(@Query() queryDto: ExportQueryDto, @Res() res: Response): Promise<void> {
    return this.reportService.exportToExcel(queryDto, 'alarm', res);
  }

  @Get('export/workorders')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '导出工单列表Excel' })
  async exportWorkorders(@Query() queryDto: ExportQueryDto, @Res() res: Response): Promise<void> {
    return this.reportService.exportToExcel(queryDto, 'workorder', res);
  }

  @Get('export/devices')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '导出设备列表Excel' })
  async exportDevices(@Query() queryDto: ExportQueryDto, @Res() res: Response): Promise<void> {
    return this.reportService.exportToExcel(queryDto, 'device', res);
  }

  @Get('export/events')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '导出停水事件列表Excel' })
  async exportEvents(@Query() queryDto: ExportQueryDto, @Res() res: Response): Promise<void> {
    return this.reportService.exportToExcel(queryDto, 'event', res);
  }
}
