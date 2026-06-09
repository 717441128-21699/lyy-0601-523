import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SubscriptionService } from './subscription.service';
import {
  CreateSubscriptionDto,
  UpdateSubscriptionDto,
  SubscriptionIdParamDto,
  ToggleSubscriptionDto,
  MatchSubscriptionDto,
} from './dto/subscription.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';
import { Subscription } from '@prisma/client';

@ApiTags('通知订阅')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Post()
  @ApiOperation({ summary: '创建订阅' })
  async createSubscription(
    @Body() dto: CreateSubscriptionDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Subscription> {
    return this.subscriptionService.createSubscription(dto, user.id);
  }

  @Get('my')
  @ApiOperation({ summary: '获取当前用户的订阅列表' })
  async getMySubscriptions(@CurrentUser() user: CurrentUserPayload): Promise<Subscription[]> {
    return this.subscriptionService.getUserSubscriptions(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: '获取订阅详情' })
  async getSubscriptionById(@Param() param: SubscriptionIdParamDto): Promise<Subscription> {
    return this.subscriptionService.getSubscriptionById(param.id);
  }

  @Put(':id')
  @ApiOperation({ summary: '更新订阅' })
  async updateSubscription(
    @Param() param: SubscriptionIdParamDto,
    @Body() dto: UpdateSubscriptionDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Subscription> {
    return this.subscriptionService.updateSubscription(param.id, dto, user.id, user);
  }

  @Put(':id/toggle')
  @ApiOperation({ summary: '启用/禁用订阅' })
  async toggleSubscription(
    @Param() param: SubscriptionIdParamDto,
    @Body() dto: ToggleSubscriptionDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<Subscription> {
    return this.subscriptionService.toggleSubscription(param.id, dto.enabled, user.id, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除订阅' })
  async deleteSubscription(
    @Param() param: SubscriptionIdParamDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<void> {
    return this.subscriptionService.deleteSubscription(param.id, user.id, user);
  }

  @Post('match')
  @ApiOperation({ summary: '匹配订阅用户' })
  async matchSubscriptions(@Body() dto: MatchSubscriptionDto) {
    return this.subscriptionService.matchSubscriptionsByDto(dto);
  }

  @Get('duty/officers')
  @ApiOperation({ summary: '获取当前值班人员' })
  async getDutyOfficers() {
    return this.subscriptionService.getDutyOfficers();
  }
}
