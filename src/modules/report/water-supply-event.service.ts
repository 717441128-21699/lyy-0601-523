import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { WaterSupplyStatus } from '@prisma/client';
import {
  CreateWaterSupplyEventDto,
  UpdateWaterSupplyEventDto,
  QueryEventDto,
  PointQueryDto,
} from './dto/event.dto';
import {
  WaterSupplyEventWithArea,
  Point,
  PointCheckResponse,
  PointCheckResult,
} from './types/report.types';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { createPolygonWKT } from '@common/utils/geo.utils';
import { generateEventNo } from '@common/utils/generator.utils';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import { CurrentUserPayload } from '@common/decorators/current-user.decorator';

@Injectable()
export class WaterSupplyEventService {
  private readonly logger = new Logger(WaterSupplyEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createEvent(
    createDto: CreateWaterSupplyEventDto,
    user: CurrentUserPayload,
  ): Promise<WaterSupplyEventWithArea> {
    const { affectedArea, ...rest } = createDto;

    if (affectedArea.length < 3) {
      throw new BusinessException('影响范围至少需要3个坐标点');
    }

    const polygonWKT = createPolygonWKT({ points: affectedArea });
    const eventNo = generateEventNo();

    const result = await this.prisma.$queryRaw<any[]>`
      INSERT INTO "WaterSupplyEvent" (
        id, "eventNo", "eventType", title, description, status,
        "affectedArea", "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", cause, measures,
        "createdById", "createdAt", "updatedAt"
      ) VALUES (
        uuid_generate_v4(),
        ${eventNo},
        ${rest.eventType},
        ${rest.title},
        ${rest.description},
        ${WaterSupplyStatus.INTERRUPTED}::"WaterSupplyStatus",
        ST_GeomFromText(${polygonWKT}),
        ${rest.affectedAddress || null},
        ${rest.affectedPopulation || null},
        ${rest.startTime}::timestamp,
        ${rest.estimatedEndTime || null}::timestamp,
        ${rest.cause || null},
        ${rest.measures || null},
        ${user.id},
        NOW(),
        NOW()
      )
      RETURNING 
        id, "eventNo", "eventType", title, description, status,
        ST_AsText("affectedArea") as "affectedAreaWkt",
        ST_Area("affectedArea"::geography) as "affectedArea",
        "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", "actualEndTime",
        cause, measures, "createdById", "createdAt", "updatedAt"
    `;

    if (!result || result.length === 0) {
      throw new BusinessException('创建事件失败');
    }

    return this.formatEventResult(result[0]);
  }

  async updateEvent(
    id: string,
    updateDto: UpdateWaterSupplyEventDto,
  ): Promise<WaterSupplyEventWithArea> {
    const event = await this.getEventById(id);

    const { affectedArea, ...rest } = updateDto;

    const setClauses: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    Object.entries(rest).forEach(([key, value]) => {
      if (value !== undefined) {
        if (key === 'status') {
          setClauses.push(`"${key}" = $${paramIndex}::"WaterSupplyStatus"`);
        } else if (key === 'startTime' || key === 'estimatedEndTime') {
          setClauses.push(`"${key}" = $${paramIndex}::timestamp`);
        } else {
          setClauses.push(`"${key}" = $${paramIndex}`);
        }
        params.push(value);
        paramIndex++;
      }
    });

    if (affectedArea) {
      if (affectedArea.length < 3) {
        throw new BusinessException('影响范围至少需要3个坐标点');
      }
      const polygonWKT = createPolygonWKT({ points: affectedArea });
      setClauses.push(`"affectedArea" = ST_GeomFromText($${paramIndex})`);
      params.push(polygonWKT);
      paramIndex++;
    }

    if (setClauses.length === 0) {
      return event;
    }

    setClauses.push(`"updatedAt" = NOW()`);
    params.push(id);

    const sql = `
      UPDATE "WaterSupplyEvent"
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING 
        id, "eventNo", "eventType", title, description, status,
        ST_AsText("affectedArea") as "affectedAreaWkt",
        ST_Area("affectedArea"::geography) as "affectedArea",
        "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", "actualEndTime",
        cause, measures, "createdById", "createdAt", "updatedAt"
    `;

    const result = (await this.prisma.$queryRawUnsafe(sql, ...params)) as any[];

    if (!result || result.length === 0) {
      throw new BusinessException('更新事件失败');
    }

    return this.formatEventResult(result[0]);
  }

  async updateEventStatus(
    id: string,
    status: WaterSupplyStatus,
  ): Promise<WaterSupplyEventWithArea> {
    return this.updateEvent(id, { status });
  }

  async endEvent(id: string): Promise<WaterSupplyEventWithArea> {
    const event = await this.getEventById(id);

    if (event.status === WaterSupplyStatus.RESTORED) {
      throw new BusinessException('事件已结束');
    }

    const result = await this.prisma.$queryRaw<any[]>`
      UPDATE "WaterSupplyEvent"
      SET 
        status = ${WaterSupplyStatus.RESTORED}::"WaterSupplyStatus",
        "actualEndTime" = NOW()::timestamp,
        "updatedAt" = NOW()
      WHERE id = ${id}
      RETURNING 
        id, "eventNo", "eventType", title, description, status,
        ST_AsText("affectedArea") as "affectedAreaWkt",
        ST_Area("affectedArea"::geography) as "affectedArea",
        "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", "actualEndTime",
        cause, measures, "createdById", "createdAt", "updatedAt"
    `;

    if (!result || result.length === 0) {
      throw new BusinessException('结束事件失败');
    }

    return this.formatEventResult(result[0]);
  }

  async getEventById(id: string): Promise<WaterSupplyEventWithArea> {
    const result = await this.prisma.$queryRaw<any[]>`
      SELECT 
        id, "eventNo", "eventType", title, description, status,
        ST_AsText("affectedArea") as "affectedAreaWkt",
        ST_Area("affectedArea"::geography) as "affectedArea",
        "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", "actualEndTime",
        cause, measures, "createdById", "createdAt", "updatedAt"
      FROM "WaterSupplyEvent"
      WHERE id = ${id}
    `;

    if (!result || result.length === 0) {
      throw new NotFoundException('停水事件不存在');
    }

    return this.formatEventResult(result[0]);
  }

  async getEventList(queryDto: QueryEventDto): Promise<PaginatedResult<WaterSupplyEventWithArea>> {
    const { page, pageSize, skip, take, status, eventType, timeRange } = queryDto;

    const whereClauses: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (status) {
      whereClauses.push(`status = $${paramIndex}::"WaterSupplyStatus"`);
      params.push(status);
      paramIndex++;
    }

    if (eventType) {
      whereClauses.push(`"eventType" LIKE $${paramIndex}`);
      params.push(`%${eventType}%`);
      paramIndex++;
    }

    if (timeRange?.startTime) {
      whereClauses.push(`"startTime" >= $${paramIndex}::timestamp`);
      params.push(timeRange.startTime);
      paramIndex++;
    }

    if (timeRange?.endTime) {
      whereClauses.push(`"startTime" <= $${paramIndex}::timestamp`);
      params.push(timeRange.endTime);
      paramIndex++;
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countSql = `
      SELECT COUNT(*) as count
      FROM "WaterSupplyEvent"
      ${whereSql}
    `;

    const listSql = `
      SELECT 
        id, "eventNo", "eventType", title, description, status,
        ST_AsText("affectedArea") as "affectedAreaWkt",
        ST_Area("affectedArea"::geography) as "affectedArea",
        "affectedAddress", "affectedPopulation",
        "startTime", "estimatedEndTime", "actualEndTime",
        cause, measures, "createdById", "createdAt", "updatedAt"
      FROM "WaterSupplyEvent"
      ${whereSql}
      ORDER BY "startTime" DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const [countResult, listResult] = await Promise.all([
      this.prisma.$queryRawUnsafe(countSql, ...params) as unknown as any[],
      this.prisma.$queryRawUnsafe(listSql, ...params, take, skip) as unknown as any[],
    ]);

    const total = parseInt(countResult[0]?.count || '0', 10);
    const list = listResult.map((item) => this.formatEventResult(item));

    return createPaginatedResult(list, total, page!, pageSize!);
  }

  async isPointInAffectedArea(
    eventId: string,
    pointQuery: PointQueryDto,
  ): Promise<PointCheckResponse> {
    const { longitude, latitude } = pointQuery;

    if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
      throw new BusinessException('坐标格式不正确，经度范围: -180~180，纬度范围: -90~90');
    }

    const eventResult = await this.prisma.$queryRaw<any[]>`
      SELECT id, title, "affectedArea" IS NOT NULL as "hasArea"
      FROM "WaterSupplyEvent"
      WHERE id = ${eventId}
    `;

    if (!eventResult || eventResult.length === 0) {
      return {
        code: PointCheckResult.NOT_FOUND,
        message: '停水事件不存在',
        isInside: null,
        eventId,
      };
    }

    const event = eventResult[0];
    if (!event.hasArea) {
      return {
        code: PointCheckResult.NO_AFFECTED_AREA,
        message: '停水事件未设置影响范围',
        isInside: null,
        eventId,
        eventTitle: event.title,
      };
    }

    const pointWKT = `SRID=4326;POINT(${longitude} ${latitude})`;

    let result: any[];
    try {
      result = await this.prisma.$queryRaw<any[]>`
        SELECT 
          ST_Contains("affectedArea", ST_GeomFromText(${pointWKT})) as "isInside",
          ST_Distance("affectedArea"::geography, ST_GeomFromText(${pointWKT})::geography) as distance
        FROM "WaterSupplyEvent"
        WHERE id = ${eventId}
      `;
    } catch (error) {
      this.logger.error(`空间查询失败: ${error.message}`);
      throw new BusinessException('坐标格式不正确，无法进行空间查询');
    }

    if (!result || result.length === 0) {
      return {
        code: PointCheckResult.NOT_FOUND,
        message: '停水事件不存在',
        isInside: null,
        eventId,
      };
    }

    const isInside = result[0].isInside;
    const distance = result[0].distance ? Math.round(result[0].distance * 100) / 100 : undefined;

    if (isInside) {
      return {
        code: PointCheckResult.INSIDE,
        message: '坐标点在停水影响范围内',
        isInside: true,
        distance,
        eventId,
        eventTitle: event.title,
      };
    } else {
      return {
        code: PointCheckResult.OUTSIDE,
        message: '坐标点不在停水影响范围内',
        isInside: false,
        distance,
        eventId,
        eventTitle: event.title,
      };
    }
  }

  async getAffectedDevices(eventId: string): Promise<any[]> {
    await this.getEventById(eventId);

    const result = await this.prisma.$queryRaw<any[]>`
      SELECT 
        d.id, d."deviceCode", d."deviceName", d."deviceType", d.status,
        d.address, d.longitude, d.latitude,
        ST_AsText(d.location) as "locationWkt",
        ST_Distance(e."affectedArea"::geography, d.location::geography) as distance
      FROM "Device" d
      JOIN "WaterSupplyEvent" e ON e.id = ${eventId}
      WHERE d."isActive" = true
        AND ST_Intersects(e."affectedArea", d.location)
      ORDER BY distance ASC
    `;

    return result.map((device) => ({
      ...device,
      distance: device.distance ? Math.round(device.distance * 100) / 100 : undefined,
    }));
  }

  private parsePolygonWKT(wkt: string): Point[] | undefined {
    if (!wkt) return undefined;

    const match = wkt.match(/POLYGON\(\(([^)]+)\)\)/);
    if (!match) return undefined;

    const coordsStr = match[1];
    const coordPairs = coordsStr.split(', ');

    const points: Point[] = [];
    for (let i = 0; i < coordPairs.length - 1; i++) {
      const [lon, lat] = coordPairs[i].trim().split(' ');
      points.push({
        longitude: parseFloat(lon),
        latitude: parseFloat(lat),
      });
    }

    return points;
  }

  private formatEventResult(raw: any): WaterSupplyEventWithArea {
    return {
      id: raw.id,
      eventNo: raw.eventNo,
      eventType: raw.eventType,
      title: raw.title,
      description: raw.description,
      status: raw.status,
      affectedAreaWkt: raw.affectedAreaWkt,
      affectedAreaCoordinates: this.parsePolygonWKT(raw.affectedAreaWkt),
      affectedAddress: raw.affectedAddress,
      affectedPopulation: raw.affectedPopulation,
      startTime: raw.startTime,
      estimatedEndTime: raw.estimatedEndTime,
      actualEndTime: raw.actualEndTime,
      cause: raw.cause,
      measures: raw.measures,
      affectedArea: raw.affectedArea ? Math.round(raw.affectedArea * 100) / 100 : undefined,
      createdById: raw.createdById,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  }
}
