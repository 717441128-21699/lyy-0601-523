import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CredentialService } from './credential.service';
import {
  CreateCredentialDto,
  UpdateCredentialDto,
  QueryCredentialDto,
  CredentialIdParamDto,
  VerifyCredentialDto,
  VerifySignatureDto,
} from './dto/credential.dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { UserRole, ApiCredential } from '@prisma/client';
import { CurrentUser, CurrentUserPayload } from '@common/decorators/current-user.decorator';
import { PaginatedResult } from '@common/dto/pagination.dto';

@ApiTags('通知订阅')
@Controller('credentials')
export class CredentialController {
  constructor(private readonly credentialService: CredentialService) {}

  @Post('verify')
  @ApiOperation({ summary: '验证凭证（无需鉴权，供外部调用）' })
  async verifyCredential(@Body() dto: VerifyCredentialDto) {
    return this.credentialService.verifyCredential(dto);
  }

  @Post('verify-signature')
  @ApiOperation({ summary: 'HMAC-SHA256 签名验证（无需鉴权，供外部调用）' })
  async verifySignature(@Body() dto: VerifySignatureDto) {
    return this.credentialService.verifySignature(dto);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '创建凭证' })
  async createCredential(
    @Body() dto: CreateCredentialDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<ApiCredential> {
    return this.credentialService.createCredential(dto, user.id);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '获取凭证列表（分页）' })
  async getCredentialList(
    @Query() queryDto: QueryCredentialDto,
  ): Promise<PaginatedResult<ApiCredential>> {
    return this.credentialService.getCredentialList(queryDto);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '获取凭证详情' })
  async getCredentialById(@Param() param: CredentialIdParamDto): Promise<ApiCredential> {
    return this.credentialService.getCredentialById(param.id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '更新凭证' })
  async updateCredential(
    @Param() param: CredentialIdParamDto,
    @Body() dto: UpdateCredentialDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<ApiCredential> {
    return this.credentialService.updateCredential(param.id, dto, user);
  }

  @Put(':id/revoke')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '撤销凭证' })
  async revokeCredential(
    @Param() param: CredentialIdParamDto,
    @CurrentUser() user: CurrentUserPayload,
  ): Promise<ApiCredential> {
    return this.credentialService.revokeCredential(param.id, user);
  }
}
