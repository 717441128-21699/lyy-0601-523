import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '@common/prisma/prisma.service';
import { ApiCredential, CredentialStatus, UserRole } from '@prisma/client';
import {
  CreateCredentialDto,
  UpdateCredentialDto,
  QueryCredentialDto,
  VerifyCredentialDto,
  VerifySignatureDto,
} from './dto/credential.dto';
import { generateAppId, generateAppSecret } from '@common/utils/generator.utils';
import { NotFoundException, BusinessException } from '@common/exceptions/business.exception';
import { createPaginatedResult, PaginatedResult } from '@common/dto/pagination.dto';
import { CredentialVerificationResult, CREDENTIAL_CLEANUP_CRON } from './types/notification.types';
import { CurrentUserPayload } from '@common/decorators/current-user.decorator';
import * as crypto from 'crypto';

@Injectable()
export class CredentialService {
  private readonly logger = new Logger(CredentialService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createCredential(
    createCredentialDto: CreateCredentialDto,
    createdById: string,
  ): Promise<ApiCredential> {
    const appId = generateAppId();
    const appSecret = generateAppSecret();

    return this.prisma.apiCredential.create({
      data: {
        ...createCredentialDto,
        appId,
        appSecret,
        status: CredentialStatus.ACTIVE,
        createdById,
        allowedIps: createCredentialDto.allowedIps || [],
        permissions: createCredentialDto.permissions || [],
      },
    });
  }

  async getCredentialById(id: string): Promise<ApiCredential> {
    const credential = await this.prisma.apiCredential.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            realName: true,
          },
        },
      },
    });

    if (!credential) {
      throw new NotFoundException('凭证不存在');
    }

    return credential;
  }

  async getCredentialList(queryDto: QueryCredentialDto): Promise<PaginatedResult<ApiCredential>> {
    const { page, pageSize, skip, take, status } = queryDto;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    const [list, total] = await Promise.all([
      this.prisma.apiCredential.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          createdBy: {
            select: {
              id: true,
              username: true,
              realName: true,
            },
          },
        },
      }),
      this.prisma.apiCredential.count({ where }),
    ]);

    return createPaginatedResult(list, total, page, pageSize);
  }

  async updateCredential(
    id: string,
    updateCredentialDto: UpdateCredentialDto,
    user: CurrentUserPayload,
  ): Promise<ApiCredential> {
    const credential = await this.getCredentialById(id);

    if (credential.createdById !== user.id && user.role !== UserRole.ADMIN) {
      throw new BusinessException('无权限修改此凭证');
    }

    if (credential.status === CredentialStatus.REVOKED) {
      throw new BusinessException('已撤销的凭证无法修改');
    }

    return this.prisma.apiCredential.update({
      where: { id },
      data: updateCredentialDto,
    });
  }

  async revokeCredential(id: string, user: CurrentUserPayload): Promise<ApiCredential> {
    const credential = await this.getCredentialById(id);

    if (credential.createdById !== user.id && user.role !== UserRole.ADMIN) {
      throw new BusinessException('无权限撤销此凭证');
    }

    if (credential.status === CredentialStatus.REVOKED) {
      throw new BusinessException('凭证已撤销');
    }

    return this.prisma.apiCredential.update({
      where: { id },
      data: { status: CredentialStatus.REVOKED },
    });
  }

  async verifyCredential(
    verifyCredentialDto: VerifyCredentialDto,
  ): Promise<CredentialVerificationResult> {
    const { appId, appSecret, ip } = verifyCredentialDto;

    const credential = await this.prisma.apiCredential.findUnique({
      where: { appId },
    });

    if (!credential) {
      return { valid: false, message: '凭证不存在' };
    }

    if (credential.status !== CredentialStatus.ACTIVE) {
      return { valid: false, message: `凭证状态为 ${credential.status}，不可用` };
    }

    if (credential.expiresAt && new Date() > credential.expiresAt) {
      await this.prisma.apiCredential.update({
        where: { id: credential.id },
        data: { status: CredentialStatus.EXPIRED },
      });
      return { valid: false, message: '凭证已过期' };
    }

    if (credential.allowedIps.length > 0) {
      if (!ip) {
        return { valid: false, message: '该凭证配置了IP白名单，请求必须携带IP地址' };
      }
      const ipAllowed = credential.allowedIps.some((allowedIp) => {
        if (allowedIp.includes('/')) {
          return this.isIpInSubnet(ip, allowedIp);
        }
        return allowedIp === ip;
      });

      if (!ipAllowed) {
        return { valid: false, message: 'IP地址不在白名单中' };
      }
    }

    if (credential.appSecret !== appSecret) {
      return { valid: false, message: '密钥错误' };
    }

    await this.updateCredentialUsage(credential.id);

    return {
      valid: true,
      appId: credential.appId,
      permissions: credential.permissions,
      message: '验证成功',
    };
  }

  async verifySignature(
    verifySignatureDto: VerifySignatureDto,
  ): Promise<CredentialVerificationResult> {
    const { appId, timestamp, nonce, signature, ip, body = '' } = verifySignatureDto;

    const credential = await this.prisma.apiCredential.findUnique({
      where: { appId },
    });

    if (!credential) {
      return { valid: false, message: '凭证不存在' };
    }

    if (credential.status !== CredentialStatus.ACTIVE) {
      return { valid: false, message: `凭证状态为 ${credential.status}，不可用` };
    }

    if (credential.expiresAt && new Date() > credential.expiresAt) {
      await this.prisma.apiCredential.update({
        where: { id: credential.id },
        data: { status: CredentialStatus.EXPIRED },
      });
      return { valid: false, message: '凭证已过期' };
    }

    if (credential.allowedIps.length > 0) {
      if (!ip) {
        return { valid: false, message: '该凭证配置了IP白名单，请求必须携带IP地址' };
      }
      const ipAllowed = credential.allowedIps.some((allowedIp) => {
        if (allowedIp.includes('/')) {
          return this.isIpInSubnet(ip, allowedIp);
        }
        return allowedIp === ip;
      });

      if (!ipAllowed) {
        return { valid: false, message: 'IP地址不在白名单中' };
      }
    }

    const now = Date.now();
    const requestTime = parseInt(timestamp, 10);
    if (Math.abs(now - requestTime) > 5 * 60 * 1000) {
      return { valid: false, message: '请求时间戳过期' };
    }

    const signStr = `${appId}${timestamp}${nonce}${body}${credential.appSecret}`;
    const computedSignature = crypto
      .createHmac('sha256', credential.appSecret)
      .update(signStr)
      .digest('hex');

    if (computedSignature !== signature) {
      return { valid: false, message: '签名验证失败' };
    }

    await this.updateCredentialUsage(credential.id);

    return {
      valid: true,
      appId: credential.appId,
      permissions: credential.permissions,
      message: '验证成功',
    };
  }

  private async updateCredentialUsage(credentialId: string): Promise<void> {
    await this.prisma.apiCredential.update({
      where: { id: credentialId },
      data: {
        lastUsedAt: new Date(),
        usageCount: {
          increment: 1,
        },
      },
    });
  }

  private isIpInSubnet(ip: string, subnet: string): boolean {
    try {
      const [subnetIp, prefix] = subnet.split('/');
      const prefixLength = parseInt(prefix, 10);

      const ipNum = this.ipToNumber(ip);
      const subnetNum = this.ipToNumber(subnetIp);
      const mask = ~((1 << (32 - prefixLength)) - 1) >>> 0;

      return (ipNum & mask) === (subnetNum & mask);
    } catch {
      return false;
    }
  }

  private ipToNumber(ip: string): number {
    return (
      ip.split('.').reduce((acc, octet, index) => {
        return acc + (parseInt(octet, 10) << ((3 - index) * 8));
      }, 0) >>> 0
    );
  }

  @Cron(CREDENTIAL_CLEANUP_CRON)
  async cleanupExpiredCredentials(): Promise<void> {
    this.logger.log('开始清理过期凭证');

    const now = new Date();
    const result = await this.prisma.apiCredential.updateMany({
      where: {
        status: CredentialStatus.ACTIVE,
        expiresAt: {
          lte: now,
        },
      },
      data: {
        status: CredentialStatus.EXPIRED,
      },
    });

    this.logger.log(`清理了 ${result.count} 条过期凭证`);
  }
}
