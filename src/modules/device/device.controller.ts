import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DeviceService } from './device.service';
import {
  CreateDeviceDto,
  DeviceIdParamDto,
  QueryDeviceDto,
  UpdateDeviceDto,
} from './dto/device.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';
import { Device } from '@prisma/client';

@ApiTags('设备接入')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('devices')
export class DeviceController {
  constructor(private readonly deviceService: DeviceService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建设备' })
  async createDevice(@Body() createDeviceDto: CreateDeviceDto) {
    return this.deviceService.createDevice(createDeviceDto);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取设备详情' })
  async getDeviceById(@Param() param: DeviceIdParamDto) {
    return this.deviceService.getDeviceById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取设备列表（支持筛选、分页）' })
  async getDeviceList(@Query() queryDto: QueryDeviceDto): Promise<PaginatedResult<Device>> {
    return this.deviceService.getDeviceList(queryDto);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新设备' })
  async updateDevice(@Param() param: DeviceIdParamDto, @Body() updateDeviceDto: UpdateDeviceDto) {
    return this.deviceService.updateDevice(param.id, updateDeviceDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '删除设备（软删除）' })
  async deleteDevice(@Param() param: DeviceIdParamDto) {
    await this.deviceService.deleteDevice(param.id);
    return { message: '删除成功' };
  }
}
