import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { DeviceThreshold, Prisma } from '@prisma/client';
import {
  CreateDeviceThresholdDto,
  DeviceThresholdQueryDto,
  UpdateDeviceThresholdDto,
} from './dto/threshold.dto';
import { ConflictException, NotFoundException } from '@common/exceptions/business.exception';
import { DeviceService } from './device.service';

@Injectable()
export class DeviceThresholdService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly deviceService: DeviceService,
  ) {}

  async createThreshold(createDto: CreateDeviceThresholdDto): Promise<DeviceThreshold> {
    await this.deviceService.getDeviceById(createDto.deviceId);

    const existingThreshold = await this.prisma.deviceThreshold.findUnique({
      where: {
        deviceId_metricName: {
          deviceId: createDto.deviceId,
          metricName: createDto.metricName,
        },
      },
    });

    if (existingThreshold) {
      throw new ConflictException('该设备该指标的阈值配置已存在');
    }

    return this.prisma.deviceThreshold.create({
      data: createDto,
    });
  }

  async getThresholdById(id: string): Promise<DeviceThreshold> {
    const threshold = await this.prisma.deviceThreshold.findUnique({
      where: { id },
    });

    if (!threshold) {
      throw new NotFoundException('阈值配置不存在');
    }

    return threshold;
  }

  async getThresholdByDeviceAndMetric(
    deviceId: string,
    metricName: string,
  ): Promise<DeviceThreshold | null> {
    return this.prisma.deviceThreshold.findUnique({
      where: {
        deviceId_metricName: {
          deviceId,
          metricName,
        },
      },
    });
  }

  async getThresholdList(queryDto: DeviceThresholdQueryDto): Promise<DeviceThreshold[]> {
    const { deviceId, metricName } = queryDto;

    const where: Prisma.DeviceThresholdWhereInput = {};

    if (deviceId) {
      where.deviceId = deviceId;
    }

    if (metricName) {
      where.metricName = metricName;
    }

    return this.prisma.deviceThreshold.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getThresholdsByDeviceId(deviceId: string): Promise<DeviceThreshold[]> {
    return this.prisma.deviceThreshold.findMany({
      where: { deviceId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateThreshold(id: string, updateDto: UpdateDeviceThresholdDto): Promise<DeviceThreshold> {
    await this.getThresholdById(id);

    return this.prisma.deviceThreshold.update({
      where: { id },
      data: updateDto,
    });
  }

  async deleteThreshold(id: string): Promise<void> {
    await this.getThresholdById(id);

    await this.prisma.deviceThreshold.delete({
      where: { id },
    });
  }
}
