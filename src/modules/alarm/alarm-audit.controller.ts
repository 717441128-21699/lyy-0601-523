import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AlarmAuditService } from './alarm-audit.service';
import { AuditAlarmDto, QueryAlarmAuditDto, AlarmAuditIdParamDto } from './dto/audit.dto';
import { AlarmIdParamDto } from './dto/alarm.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { AlarmAudit } from '@prisma/client';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';

@ApiTags('告警中心')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('alarm-audits')
export class AlarmAuditController {
  constructor(private readonly alarmAuditService: AlarmAuditService) {}

  @Post(':id/audit')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '审核告警关闭申请' })
  async auditAlarm(
    @Param() param: AlarmIdParamDto,
    @Body() auditDto: AuditAlarmDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.alarmAuditService.auditAlarm(param.id, auditDto, user);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '获取审核记录详情' })
  async getAuditById(@Param() param: AlarmAuditIdParamDto) {
    return this.alarmAuditService.getAuditById(param.id);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '获取审核记录列表（支持筛选、分页）' })
  async getAuditList(@Query() queryDto: QueryAlarmAuditDto): Promise<PaginatedResult<AlarmAudit>> {
    return this.alarmAuditService.getAuditList(queryDto);
  }

  @Get('alarm/:alarmId')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '获取指定告警的审核记录列表' })
  async getAuditsByAlarmId(@Param() param: AlarmIdParamDto) {
    return this.alarmAuditService.getAuditsByAlarmId(param.id);
  }
}
