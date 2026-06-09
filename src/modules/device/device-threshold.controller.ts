import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DeviceThresholdService } from './device-threshold.service';
import {
  CreateDeviceThresholdDto,
  DeviceThresholdQueryDto,
  ThresholdIdParamDto,
  UpdateDeviceThresholdDto,
} from './dto/threshold.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { DeviceIdParamDto } from './dto/device.dto';

@ApiTags('设备接入')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('device-thresholds')
export class DeviceThresholdController {
  constructor(private readonly thresholdService: DeviceThresholdService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建设备阈值配置' })
  async createThreshold(@Body() createDto: CreateDeviceThresholdDto) {
    return this.thresholdService.createThreshold(createDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取阈值配置详情' })
  async getThresholdById(@Param() param: ThresholdIdParamDto) {
    return this.thresholdService.getThresholdById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取阈值配置列表' })
  async getThresholdList(@Query() queryDto: DeviceThresholdQueryDto) {
    return this.thresholdService.getThresholdList(queryDto);
  }

  @Get('device/:id')
  @ApiOperation({ summary: '获取指定设备的所有阈值配置' })
  async getThresholdsByDeviceId(@Param() param: DeviceIdParamDto) {
    return this.thresholdService.getThresholdsByDeviceId(param.id);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新阈值配置' })
  async updateThreshold(
    @Param() param: ThresholdIdParamDto,
    @Body() updateDto: UpdateDeviceThresholdDto,
  ) {
    return this.thresholdService.updateThreshold(param.id, updateDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '删除阈值配置' })
  async deleteThreshold(@Param() param: ThresholdIdParamDto) {
    await this.thresholdService.deleteThreshold(param.id);
    return { message: '删除成功' };
  }
}
