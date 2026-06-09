import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AlarmService } from './alarm.service';
import {
  CreateAlarmDto,
  QueryAlarmDto,
  AlarmIdParamDto,
  CloseAlarmDto,
  MergeAlarmsDto,
  QueryMergeableAlarmsDto,
} from './dto/alarm.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { Alarm } from '@prisma/client';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';

@ApiTags('告警中心')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('alarms')
export class AlarmController {
  constructor(private readonly alarmService: AlarmService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建告警' })
  async createAlarm(@Body() createAlarmDto: CreateAlarmDto) {
    return this.alarmService.createAlarm(createAlarmDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取告警详情' })
  async getAlarmById(@Param() param: AlarmIdParamDto) {
    return this.alarmService.getAlarmById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取告警列表（支持筛选、分页）' })
  async getAlarmList(@Query() queryDto: QueryAlarmDto): Promise<PaginatedResult<Alarm>> {
    return this.alarmService.getAlarmList(queryDto);
  }

  @Put(':id/acknowledge')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.INSPECTOR)
  @ApiOperation({ summary: '确认告警' })
  async acknowledgeAlarm(@Param() param: AlarmIdParamDto, @CurrentUser() user: CurrentUserPayload) {
    return this.alarmService.acknowledgeAlarm(param.id, user);
  }

  @Put(':id/process')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.INSPECTOR)
  @ApiOperation({ summary: '处理告警' })
  async processAlarm(@Param() param: AlarmIdParamDto, @CurrentUser() user: CurrentUserPayload) {
    return this.alarmService.processAlarm(param.id, user);
  }

  @Put(':id/close')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER, UserRole.INSPECTOR)
  @ApiOperation({ summary: '关闭告警' })
  async closeAlarm(
    @Param() param: AlarmIdParamDto,
    @Body() closeDto: CloseAlarmDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.alarmService.closeAlarm(param.id, closeDto, user);
  }

  @Put(':id/escalate')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '升级告警' })
  async escalateAlarm(@Param() param: AlarmIdParamDto, @CurrentUser() user: CurrentUserPayload) {
    return this.alarmService.escalateAlarm(param.id, user);
  }

  @Post('merge')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '合并重复告警' })
  async mergeAlarms(@Body() mergeDto: MergeAlarmsDto, @CurrentUser() user: CurrentUserPayload) {
    return this.alarmService.mergeAlarms(mergeDto, user);
  }

  @Get('mergeable/list')
  @ApiOperation({ summary: '查询待合并的告警列表' })
  async getMergeableAlarms(
    @Query() queryDto: QueryMergeableAlarmsDto,
  ): Promise<PaginatedResult<Alarm>> {
    return this.alarmService.getMergeableAlarms(queryDto);
  }
}
