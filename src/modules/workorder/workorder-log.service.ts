import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { WorkorderLog, WorkorderStatus } from '@prisma/client';
import { CreateWorkorderLogDto, QueryWorkorderLogDto } from './dto/log.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { NotFoundException } from '@common/exceptions/business.exception';

@Injectable()
export class WorkorderLogService {
  constructor(private readonly prisma: PrismaService) {}

  async createLog(
    workorderId: string,
    operatorId: string,
    action: string,
    remark?: string,
    beforeStatus?: WorkorderStatus,
    afterStatus?: WorkorderStatus,
    attachmentUrls: string[] = [],
  ): Promise<WorkorderLog> {
    return this.prisma.workorderLog.create({
      data: {
        workorderId,
        operatorId,
        action,
        remark,
        beforeStatus,
        afterStatus,
        attachmentUrls,
      },
    });
  }

  async createLogFromDto(dto: CreateWorkorderLogDto, operatorId: string): Promise<WorkorderLog> {
    return this.prisma.workorderLog.create({
      data: {
        ...dto,
        operatorId,
        attachmentUrls: dto.attachmentUrls || [],
      },
    });
  }

  async getLogById(id: string): Promise<WorkorderLog> {
    const log = await this.prisma.workorderLog.findUnique({
      where: { id },
      include: {
        operator: {
          select: {
            id: true,
            username: true,
            realName: true,
          },
        },
      },
    });

    if (!log) {
      throw new NotFoundException('工单日志不存在');
    }

    return log;
  }

  async getLogsByWorkorderId(workorderId: string): Promise<WorkorderLog[]> {
    return this.prisma.workorderLog.findMany({
      where: { workorderId },
      include: {
        operator: {
          select: {
            id: true,
            username: true,
            realName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getLogList(queryDto: QueryWorkorderLogDto): Promise<PaginatedResult<WorkorderLog>> {
    const { page, pageSize, skip, take, workorderId, operatorId, action, dateRange } = queryDto;

    const where: any = {};

    if (workorderId) {
      where.workorderId = workorderId;
    }

    if (operatorId) {
      where.operatorId = operatorId;
    }

    if (action) {
      where.action = action;
    }

    if (dateRange?.startTime) {
      where.createdAt = {
        ...where.createdAt,
        gte: dateRange.startTime,
      };
    }

    if (dateRange?.endTime) {
      where.createdAt = {
        ...where.createdAt,
        lte: dateRange.endTime,
      };
    }

    const [list, total] = await Promise.all([
      this.prisma.workorderLog.findMany({
        where,
        skip,
        take,
        include: {
          operator: {
            select: {
              id: true,
              username: true,
              realName: true,
            },
          },
          workorder: {
            select: {
              id: true,
              workorderNo: true,
              title: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.workorderLog.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }
}
