import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DutyContactService } from './duty-contact.service';
import {
  ContactIdParamDto,
  CreateContactDto,
  QueryContactDto,
  SetOnCallDto,
  UpdateContactDto,
} from './dto/contact.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, DutyContact } from '@prisma/client';
import { PaginatedResult } from '@common/dto/pagination.dto';

@ApiTags('值班排班')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('duty/contacts')
export class DutyContactController {
  constructor(private readonly dutyContactService: DutyContactService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '创建应急联系人' })
  async createContact(@Body() createContactDto: CreateContactDto): Promise<DutyContact> {
    return this.dutyContactService.createContact(createContactDto);
  }

  @Get('oncall')
  @ApiOperation({ summary: '获取当前值班的应急联系人' })
  async getOnCallContacts(@Query('department') department?: string): Promise<DutyContact[]> {
    return this.dutyContactService.getOnCallContacts(department);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取联系人详情' })
  async getContactById(@Param() param: ContactIdParamDto): Promise<DutyContact> {
    return this.dutyContactService.getContactById(param.id);
  }

  @Get()
  @ApiOperation({ summary: '获取联系人列表（分页、筛选）' })
  async getContactList(@Query() queryDto: QueryContactDto): Promise<PaginatedResult<DutyContact>> {
    return this.dutyContactService.getContactList(queryDto);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '更新联系人' })
  async updateContact(
    @Param() param: ContactIdParamDto,
    @Body() updateContactDto: UpdateContactDto,
  ): Promise<DutyContact> {
    return this.dutyContactService.updateContact(param.id, updateContactDto);
  }

  @Patch(':id/oncall')
  @Roles(UserRole.ADMIN, UserRole.DISPATCHER)
  @ApiOperation({ summary: '设置/取消值班状态' })
  async setOnCall(
    @Param() param: ContactIdParamDto,
    @Body() setOnCallDto: SetOnCallDto,
  ): Promise<DutyContact> {
    return this.dutyContactService.setOnCall(param.id, setOnCallDto.isOnCall);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '删除联系人' })
  async deleteContact(@Param() param: ContactIdParamDto): Promise<{ message: string }> {
    await this.dutyContactService.deleteContact(param.id);
    return { message: '删除成功' };
  }
}
