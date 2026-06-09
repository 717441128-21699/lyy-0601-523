import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { Device, Prisma } from '@prisma/client';
import { CreateDeviceDto, QueryDeviceDto, UpdateDeviceDto } from './dto/device.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { createPointWKT, isValidPoint } from '@common/utils/geo.utils';
import { ConflictException, NotFoundException } from '@common/exceptions/business.exception';

@Injectable()
export class DeviceService {
  constructor(private readonly prisma: PrismaService) {}

  async createDevice(createDeviceDto: CreateDeviceDto): Promise<Device> {
    const existingDevice = await this.prisma.device.findUnique({
      where: { deviceCode: createDeviceDto.deviceCode },
    });

    if (existingDevice) {
      throw new ConflictException('设备编码已存在');
    }

    const data: any = {
      ...createDeviceDto,
    };

    if (
      isValidPoint({ longitude: createDeviceDto.longitude, latitude: createDeviceDto.latitude })
    ) {
      data.location = createPointWKT({
        longitude: createDeviceDto.longitude,
        latitude: createDeviceDto.latitude,
      });
    }

    return this.prisma.device.create({ data });
  }

  async getDeviceById(id: string): Promise<Device> {
    const device = await this.prisma.device.findUnique({
      where: { id },
    });

    if (!device) {
      throw new NotFoundException('设备不存在');
    }

    return device;
  }

  async getDeviceList(queryDto: QueryDeviceDto): Promise<PaginatedResult<Device>> {
    const { page, pageSize, skip, take, deviceType, status, deviceCode, deviceName } = queryDto;

    const where: Prisma.DeviceWhereInput = {
      isActive: true,
    };

    if (deviceType) {
      where.deviceType = deviceType;
    }

    if (status) {
      where.status = status;
    }

    if (deviceCode) {
      where.deviceCode = {
        contains: deviceCode,
      };
    }

    if (deviceName) {
      where.deviceName = {
        contains: deviceName,
      };
    }

    const [list, total] = await Promise.all([
      this.prisma.device.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.device.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async updateDevice(id: string, updateDeviceDto: UpdateDeviceDto): Promise<Device> {
    await this.getDeviceById(id);

    const data: any = {
      ...updateDeviceDto,
    };

    const hasLocation =
      updateDeviceDto.longitude !== undefined || updateDeviceDto.latitude !== undefined;
    if (
      hasLocation &&
      isValidPoint({ longitude: updateDeviceDto.longitude, latitude: updateDeviceDto.latitude })
    ) {
      data.location = createPointWKT({
        longitude: updateDeviceDto.longitude,
        latitude: updateDeviceDto.latitude,
      });
    }

    return this.prisma.device.update({
      where: { id },
      data,
    });
  }

  async deleteDevice(id: string): Promise<void> {
    await this.getDeviceById(id);

    await this.prisma.device.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async updateDeviceStatus(id: string, status: any): Promise<Device> {
    await this.getDeviceById(id);

    return this.prisma.device.update({
      where: { id },
      data: { status },
    });
  }

  async updateLastReportTime(id: string): Promise<void> {
    await this.prisma.device.update({
      where: { id },
      data: { lastReportAt: new Date() },
    });
  }
}
