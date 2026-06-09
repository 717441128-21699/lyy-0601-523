import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { DutyRoster, DutyShift, Prisma } from '@prisma/client';
import {
  BatchCreateRosterDto,
  CreateRosterDto,
  MatchContactDto,
  QueryRosterDto,
  UpdateRosterDto,
} from './dto/roster.dto';
import { ConflictException, NotFoundException } from '@common/exceptions/business.exception';

export interface CurrentDutyInfo {
  shift: DutyShift;
  dutyUsers: Array<{
    id: string;
    username: string;
    realName: string;
    phone?: string;
    department?: string;
    isBackup: boolean;
  }>;
}

export interface DutyContactInfo {
  type: 'roster' | 'contact';
  name: string;
  phone: string;
  department: string;
  position?: string;
  priority: number;
  source?: string;
}

@Injectable()
export class DutyRosterService {
  constructor(private readonly prisma: PrismaService) {}

  getShiftByTime(time: Date = new Date()): DutyShift {
    const hour = time.getHours();
    if (hour >= 8 && hour < 16) {
      return DutyShift.MORNING;
    } else if (hour >= 16 && hour < 24) {
      return DutyShift.AFTERNOON;
    } else {
      return DutyShift.NIGHT;
    }
  }

  getShiftDate(time: Date = new Date()): Date {
    const hour = time.getHours();
    const date = new Date(time);
    if (hour >= 0 && hour < 8) {
      date.setDate(date.getDate() - 1);
    }
    date.setHours(0, 0, 0, 0);
    return date;
  }

  async createRoster(createRosterDto: CreateRosterDto): Promise<DutyRoster> {
    const existing = await this.prisma.dutyRoster.findUnique({
      where: {
        dutyDate_shift_userId: {
          dutyDate: createRosterDto.dutyDate,
          shift: createRosterDto.shift,
          userId: createRosterDto.userId,
        },
      },
    });

    if (existing) {
      throw new ConflictException('该人员在此班次已有排班');
    }

    const dutyDate = new Date(createRosterDto.dutyDate);
    dutyDate.setHours(0, 0, 0, 0);

    return this.prisma.dutyRoster.create({
      data: {
        ...createRosterDto,
        dutyDate,
      },
    });
  }

  async batchCreateRoster(batchCreateDto: BatchCreateRosterDto): Promise<{ count: number }> {
    const { startDate, endDate, shifts, userIds, includeWeekends = true } = batchCreateDto;

    const start = new Date(startDate);
    const end = new Date(endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (start > end) {
      throw new ConflictException('开始日期不能晚于结束日期');
    }

    const dates: Date[] = [];
    const current = new Date(start);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (includeWeekends || (dayOfWeek !== 0 && dayOfWeek !== 6)) {
        dates.push(new Date(current));
      }
      current.setDate(current.getDate() + 1);
    }

    const rosters: Prisma.DutyRosterCreateManyInput[] = [];

    for (const date of dates) {
      for (const shift of shifts) {
        for (const userId of userIds) {
          rosters.push({
            dutyDate: new Date(date),
            shift,
            userId,
            isBackup: false,
          });
        }
      }
    }

    const result = await this.prisma.dutyRoster.createMany({
      data: rosters,
      skipDuplicates: true,
    });

    return { count: result.count };
  }

  async getRosterById(id: string): Promise<DutyRoster> {
    const roster = await this.prisma.dutyRoster.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!roster) {
      throw new NotFoundException('排班不存在');
    }

    return roster;
  }

  async getRosterList(queryDto: QueryRosterDto): Promise<{ list: DutyRoster[]; total: number }> {
    const { startTime, endTime, userId, shift } = queryDto;

    const where: Prisma.DutyRosterWhereInput = {};

    if (startTime || endTime) {
      where.dutyDate = {};
      if (startTime) {
        const start = new Date(startTime);
        start.setHours(0, 0, 0, 0);
        where.dutyDate.gte = start;
      }
      if (endTime) {
        const end = new Date(endTime);
        end.setHours(23, 59, 59, 999);
        where.dutyDate.lte = end;
      }
    }

    if (userId) {
      where.userId = userId;
    }

    if (shift) {
      where.shift = shift;
    }

    const [list, total] = await Promise.all([
      this.prisma.dutyRoster.findMany({
        where,
        include: { user: true },
        orderBy: [{ dutyDate: 'asc' }, { shift: 'asc' }],
      }),
      this.prisma.dutyRoster.count({ where }),
    ]);

    return { list, total };
  }

  async getRosterByDate(date: Date): Promise<Record<DutyShift, Array<DutyRoster & { user: any }>>> {
    const queryDate = new Date(date);
    queryDate.setHours(0, 0, 0, 0);

    const rosters = await this.prisma.dutyRoster.findMany({
      where: {
        dutyDate: queryDate,
      },
      include: { user: true },
      orderBy: [{ shift: 'asc' }, { isBackup: 'asc' }],
    });

    const result: Record<DutyShift, Array<DutyRoster & { user: any }>> = {
      [DutyShift.MORNING]: [],
      [DutyShift.AFTERNOON]: [],
      [DutyShift.NIGHT]: [],
    };

    for (const roster of rosters) {
      result[roster.shift].push(roster);
    }

    return result;
  }

  async getCurrentDuty(department?: string): Promise<CurrentDutyInfo> {
    const now = new Date();
    const shift = this.getShiftByTime(now);
    const shiftDate = this.getShiftDate(now);

    const rosters = await this.prisma.dutyRoster.findMany({
      where: {
        dutyDate: shiftDate,
        shift,
        user: department ? { department } : undefined,
      },
      include: { user: true },
      orderBy: [{ isBackup: 'asc' }],
    });

    const dutyUsers = rosters.map((roster) => ({
      id: roster.user.id,
      username: roster.user.username,
      realName: roster.user.realName,
      phone: roster.user.phone,
      department: roster.user.department,
      isBackup: roster.isBackup,
    }));

    return {
      shift,
      dutyUsers,
    };
  }

  async updateRoster(id: string, updateRosterDto: UpdateRosterDto): Promise<DutyRoster> {
    await this.getRosterById(id);

    const data: Prisma.DutyRosterUpdateInput = {
      ...updateRosterDto,
    };

    if (updateRosterDto.dutyDate) {
      const dutyDate = new Date(updateRosterDto.dutyDate);
      dutyDate.setHours(0, 0, 0, 0);
      data.dutyDate = dutyDate;
    }

    return this.prisma.dutyRoster.update({
      where: { id },
      data,
    });
  }

  async deleteRoster(id: string): Promise<void> {
    await this.getRosterById(id);
    await this.prisma.dutyRoster.delete({ where: { id } });
  }

  async getCurrentDutyContact(matchDto: MatchContactDto = {}): Promise<DutyContactInfo | null> {
    const { department, time } = matchDto;
    const queryTime = time || new Date();
    const shift = this.getShiftByTime(queryTime);
    const shiftDate = this.getShiftDate(queryTime);

    const rosterWhere: Prisma.DutyRosterWhereInput = {
      dutyDate: shiftDate,
      shift,
      isBackup: false,
    };

    if (department) {
      rosterWhere.user = {
        department: {
          contains: department,
        },
      };
    }

    const roster = await this.prisma.dutyRoster.findFirst({
      where: rosterWhere,
      include: { user: true },
    });

    if (roster && roster.user.phone) {
      return {
        type: 'roster',
        name: roster.user.realName,
        phone: roster.user.phone,
        department: roster.user.department || '',
        position: undefined,
        priority: 0,
        source: '排班表',
      };
    }

    const contactWhere: Prisma.DutyContactWhereInput = {
      isOnCall: true,
    };

    if (department) {
      contactWhere.department = {
        contains: department,
      };
    }

    const contacts = await this.prisma.dutyContact.findMany({
      where: contactWhere,
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });

    if (contacts.length > 0) {
      const contact = contacts[0];
      return {
        type: 'contact',
        name: contact.name,
        phone: contact.phone,
        department: contact.department,
        position: contact.position,
        priority: contact.priority,
        source: '应急联系人',
      };
    }

    return null;
  }
}
