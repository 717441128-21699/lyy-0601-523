import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WaterSupplyEventService } from './water-supply-event.service';
import {
  CreateWaterSupplyEventDto,
  UpdateWaterSupplyEventDto,
  QueryEventDto,
  PointQueryDto,
  EventIdParamDto,
} from './dto/event.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, WaterSupplyStatus } from '@prisma/client';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { WaterSupplyEventWithArea, PointCheckResponse } from './types/report.types';

@ApiTags('统计报表')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('water-supply-events')
export class WaterSupplyEventController {
  constructor(private readonly eventService: WaterSupplyEventService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建停水事件' })
  async createEvent(
    @Body() createDto: CreateWaterSupplyEventDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<WaterSupplyEventWithArea> {
    return this.eventService.createEvent(createDto, user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取停水事件详情（含影响范围坐标）' })
  async getEventById(@Param() param: EventIdParamDto): Promise<WaterSupplyEventWithArea> {
    return this.eventService.getEventById(param.id);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '获取停水事件列表（支持筛选、分页）' })
  async getEventList(
    @Query() queryDto: QueryEventDto,
  ): Promise<PaginatedResult<WaterSupplyEventWithArea>> {
    return this.eventService.getEventList(queryDto);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新停水事件信息' })
  async updateEvent(
    @Param() param: EventIdParamDto,
    @Body() updateDto: UpdateWaterSupplyEventDto,
  ): Promise<WaterSupplyEventWithArea> {
    return this.eventService.updateEvent(param.id, updateDto);
  }

  @Put(':id/status')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新停水事件状态' })
  async updateEventStatus(
    @Param() param: EventIdParamDto,
    @Body('status') status: WaterSupplyStatus,
  ): Promise<WaterSupplyEventWithArea> {
    return this.eventService.updateEventStatus(param.id, status);
  }

  @Put(':id/end')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '结束停水事件（记录实际结束时间，状态改为RESTORED）' })
  async endEvent(@Param() param: EventIdParamDto): Promise<WaterSupplyEventWithArea> {
    return this.eventService.endEvent(param.id);
  }

  @Get(':id/point-check')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({
    summary: '检查坐标点是否在事件影响范围内',
    description:
      '返回结果 code: NOT_FOUND(事件不存在), NO_AFFECTED_AREA(未设置影响范围), INSIDE(在范围内), OUTSIDE(在范围外)',
  })
  async checkPointInArea(
    @Param() param: EventIdParamDto,
    @Query() pointQuery: PointQueryDto,
  ): Promise<PointCheckResponse> {
    return this.eventService.isPointInAffectedArea(param.id, pointQuery);
  }

  @Get(':id/affected-devices')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.VIEWER)
  @ApiOperation({ summary: '查询受影响的设备列表' })
  async getAffectedDevices(@Param() param: EventIdParamDto): Promise<any[]> {
    return this.eventService.getAffectedDevices(param.id);
  }
}
