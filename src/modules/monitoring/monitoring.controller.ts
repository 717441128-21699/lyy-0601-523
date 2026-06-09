import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';
import { MonitoringService } from './monitoring.service';
import {
  MapPointQueryDto,
  HistoryQueryDto,
  RealtimeQueryDto,
  MapPointResponseDto,
  HistoryResponseDto,
  RealtimeDataDto,
  DeviceStatusStatsDto,
} from './dto/monitoring.dto';

@ApiTags('监测查询')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('map-points')
  @ApiOperation({
    summary: '查询地图点位',
    description: '查询所有设备的地图点位，支持按区域矩形范围、设备类型、状态筛选',
  })
  @ApiResponse({ status: 200, description: '成功返回地图点位列表', type: [MapPointResponseDto] })
  async getMapPoints(
    @Query() query: MapPointQueryDto,
    @CurrentUser() _user: CurrentUserPayload,
  ): Promise<MapPointResponseDto[]> {
    return this.monitoringService.getMapPoints(query);
  }

  @Get('history')
  @ApiOperation({
    summary: '查询历史曲线',
    description: '按设备ID和指标查询历史数据，支持时间范围、时间粒度聚合',
  })
  @ApiResponse({ status: 200, description: '成功返回历史曲线数据', type: HistoryResponseDto })
  async getHistoryData(
    @Query() query: HistoryQueryDto,
    @CurrentUser() _user: CurrentUserPayload,
  ): Promise<HistoryResponseDto> {
    return this.monitoringService.getHistoryData(query);
  }

  @Get('realtime')
  @ApiOperation({ summary: '查询实时数据', description: '查询设备最新上报数据，可指定设备ID列表' })
  @ApiResponse({ status: 200, description: '成功返回实时数据列表', type: [RealtimeDataDto] })
  async getRealtimeData(
    @Query() query: RealtimeQueryDto,
    @CurrentUser() _user: CurrentUserPayload,
  ): Promise<RealtimeDataDto[]> {
    return this.monitoringService.getRealtimeData(query);
  }

  @Get('status-stats')
  @ApiOperation({ summary: '设备状态统计', description: '按状态统计设备数量' })
  @ApiResponse({ status: 200, description: '成功返回设备状态统计', type: [DeviceStatusStatsDto] })
  async getDeviceStatusStats(
    @CurrentUser() _user: CurrentUserPayload,
  ): Promise<DeviceStatusStatsDto[]> {
    return this.monitoringService.getDeviceStatusStats();
  }
}
