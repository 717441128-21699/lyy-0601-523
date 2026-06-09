import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkorderService } from './workorder.service';
import {
  AssignWorkorderDto,
  CloseWorkorderDto,
  CompleteWorkorderDto,
  CreateWorkorderDto,
  ProcessWorkorderDto,
  QueryWorkorderDto,
  ReassignWorkorderDto,
  WorkorderIdParamDto,
} from './dto/workorder.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, Workorder } from '@prisma/client';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';
import { PaginatedResult } from '@common/dto/pagination.dto';

@ApiTags('处置工单')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('workorders')
export class WorkorderController {
  constructor(private readonly workorderService: WorkorderService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建工单' })
  async createWorkorder(
    @Body() createWorkorderDto: CreateWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.createWorkorder(createWorkorderDto, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取工单详情（包含处理日志）' })
  async getWorkorderById(@Param() param: WorkorderIdParamDto): Promise<any> {
    return this.workorderService.getWorkorderById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取工单列表（支持筛选、分页）' })
  async getWorkorderList(
    @Query() queryDto: QueryWorkorderDto,
  ): Promise<PaginatedResult<Workorder>> {
    return this.workorderService.getWorkorderList(queryDto);
  }

  @Put(':id/assign')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '派发工单' })
  async assignWorkorder(
    @Param() param: WorkorderIdParamDto,
    @Body() assignDto: AssignWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.assignWorkorder(param.id, assignDto, user.id);
  }

  @Put(':id/reassign')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '改派工单' })
  async reassignWorkorder(
    @Param() param: WorkorderIdParamDto,
    @Body() reassignDto: ReassignWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.reassignWorkorder(param.id, reassignDto, user.id);
  }

  @Put(':id/accept')
  @ApiOperation({ summary: '接单' })
  async acceptWorkorder(
    @Param() param: WorkorderIdParamDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.acceptWorkorder(param.id, user.id);
  }

  @Put(':id/process')
  @ApiOperation({ summary: '提交处理回执' })
  async processWorkorder(
    @Param() param: WorkorderIdParamDto,
    @Body() processDto: ProcessWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.processWorkorder(param.id, processDto, user.id);
  }

  @Put(':id/complete')
  @ApiOperation({ summary: '完成工单' })
  async completeWorkorder(
    @Param() param: WorkorderIdParamDto,
    @Body() completeDto: CompleteWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.completeWorkorder(param.id, completeDto, user.id);
  }

  @Put(':id/close')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '关闭工单' })
  async closeWorkorder(
    @Param() param: WorkorderIdParamDto,
    @Body() closeDto: CloseWorkorderDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.closeWorkorder(param.id, closeDto, user.id);
  }

  @Put(':id/escalate')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '手动升级工单' })
  async escalateWorkorder(
    @Param() param: WorkorderIdParamDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Workorder> {
    return this.workorderService.escalateWorkorder(param.id, user.id);
  }
}
