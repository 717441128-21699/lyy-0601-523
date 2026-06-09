import { Injectable } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { DutyContact, Prisma } from '@prisma/client';
import { CreateContactDto, QueryContactDto, UpdateContactDto } from './dto/contact.dto';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { NotFoundException } from '@common/exceptions/business.exception';

@Injectable()
export class DutyContactService {
  constructor(private readonly prisma: PrismaService) {}

  async createContact(createContactDto: CreateContactDto): Promise<DutyContact> {
    return this.prisma.dutyContact.create({
      data: createContactDto,
    });
  }

  async getContactById(id: string): Promise<DutyContact> {
    const contact = await this.prisma.dutyContact.findUnique({
      where: { id },
    });

    if (!contact) {
      throw new NotFoundException('联系人不存在');
    }

    return contact;
  }

  async getContactList(queryDto: QueryContactDto): Promise<PaginatedResult<DutyContact>> {
    const { page, pageSize, skip, take, department, isOnCall, priority, name } = queryDto;

    const where: Prisma.DutyContactWhereInput = {};

    if (department) {
      where.department = {
        contains: department,
      };
    }

    if (isOnCall !== undefined) {
      where.isOnCall = isOnCall;
    }

    if (priority !== undefined) {
      where.priority = priority;
    }

    if (name) {
      where.name = {
        contains: name,
      };
    }

    const [list, total] = await Promise.all([
      this.prisma.dutyContact.findMany({
        where,
        skip,
        take,
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.dutyContact.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async updateContact(id: string, updateContactDto: UpdateContactDto): Promise<DutyContact> {
    await this.getContactById(id);

    return this.prisma.dutyContact.update({
      where: { id },
      data: updateContactDto,
    });
  }

  async deleteContact(id: string): Promise<void> {
    await this.getContactById(id);
    await this.prisma.dutyContact.delete({ where: { id } });
  }

  async setOnCall(id: string, isOnCall: boolean): Promise<DutyContact> {
    await this.getContactById(id);

    return this.prisma.dutyContact.update({
      where: { id },
      data: { isOnCall },
    });
  }

  async getOnCallContacts(department?: string): Promise<DutyContact[]> {
    const where: Prisma.DutyContactWhereInput = {
      isOnCall: true,
    };

    if (department) {
      where.department = {
        contains: department,
      };
    }

    return this.prisma.dutyContact.findMany({
      where,
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
  }
}
