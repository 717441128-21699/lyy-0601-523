import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DutyRosterService, DutyContactInfo, CurrentDutyInfo } from './duty-roster.service';
import {
  BatchCreateRosterDto,
  CreateRosterDto,
  DateParamDto,
  MatchContactDto,
  QueryRosterDto,
  RosterIdParamDto,
  UpdateRosterDto,
} from './dto/roster.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, DutyRoster, DutyShift } from '@prisma/client';

@ApiTags('值班排班')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('duty/rosters')
export class DutyRosterController {
  constructor(private readonly dutyRosterService: DutyRosterService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建排班' })
  async createRoster(@Body() createRosterDto: CreateRosterDto): Promise<DutyRoster> {
    return this.dutyRosterService.createRoster(createRosterDto);
  }

  @Post('batch')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '批量创建排班' })
  async batchCreateRoster(
    @Body() batchCreateDto: BatchCreateRosterDto,
  ): Promise<{ count: number }> {
    return this.dutyRosterService.batchCreateRoster(batchCreateDto);
  }

  @Get('current')
  @ApiOperation({ summary: '获取当前值班人员' })
  async getCurrentDuty(@Query('department') department?: string): Promise<CurrentDutyInfo> {
    return this.dutyRosterService.getCurrentDuty(department);
  }

  @Get('contact')
  @ApiOperation({ summary: '获取当前值班联系人' })
  async getCurrentDutyContact(@Query() matchDto: MatchContactDto): Promise<DutyContactInfo | null> {
    return this.dutyRosterService.getCurrentDutyContact(matchDto);
  }

  @Get('date/:date')
  @ApiOperation({ summary: '获取指定日期的排班表' })
  async getRosterByDate(
    @Param() param: DateParamDto,
  ): Promise<Record<DutyShift, Array<DutyRoster & { user: any }>>> {
    return this.dutyRosterService.getRosterByDate(param.date);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取排班详情' })
  async getRosterById(@Param() param: RosterIdParamDto): Promise<DutyRoster> {
    return this.dutyRosterService.getRosterById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取排班列表（按日期范围、用户、班次筛选）' })
  async getRosterList(
    @Query() queryDto: QueryRosterDto,
  ): Promise<{ list: DutyRoster[]; total: number }> {
    return this.dutyRosterService.getRosterList(queryDto);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新排班' })
  async updateRoster(
    @Param() param: RosterIdParamDto,
    @Body() updateRosterDto: UpdateRosterDto,
  ): Promise<DutyRoster> {
    return this.dutyRosterService.updateRoster(param.id, updateRosterDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '删除排班' })
  async deleteRoster(@Param() param: RosterIdParamDto): Promise<{ message: string }> {
    await this.dutyRosterService.deleteRoster(param.id);
    return { message: '删除成功' };
  }
}
