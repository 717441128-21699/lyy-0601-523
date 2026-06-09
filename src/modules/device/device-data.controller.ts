import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DeviceDataService } from './device-data.service';
import {
  BatchDataReportDto,
  DataReportDto,
  DataReportIdParamDto,
  DataReportQueryDto,
} from './dto/data-report.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { DeviceIdParamDto } from './dto/device.dto';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { DeviceDataReport } from '@prisma/client';

@ApiTags('设备接入')
@Controller('device-data')
export class DeviceDataController {
  constructor(private readonly dataService: DeviceDataService) {}

  @Post('report')
  @ApiOperation({ summary: '设备数据上报（自动阈值检测、告警触发）' })
  async reportData(@Body() reportDto: DataReportDto) {
    return this.dataService.reportData(reportDto);
  }

  @Post('batch-report')
  @ApiOperation({ summary: '批量数据上报' })
  async batchReportData(@Body() batchDto: BatchDataReportDto) {
    return this.dataService.batchReportData(batchDto.data);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: '获取数据上报记录详情' })
  async getDataReportById(@Param() param: DataReportIdParamDto) {
    return this.dataService.getDataReportById(param.id);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: '获取数据上报列表（支持筛选、分页）' })
  async getDataReportList(
    @Query() queryDto: DataReportQueryDto,
  ): Promise<PaginatedResult<DeviceDataReport>> {
    return this.dataService.getDataReportList(queryDto);
  }

  @Get('latest/device/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: '获取设备最新上报数据' })
  async getLatestDataByDeviceId(
    @Param() param: DeviceIdParamDto,
    @Query('metricName') metricName?: string,
  ) {
    return this.dataService.getLatestDataByDeviceId(param.id, metricName);
  }
}
