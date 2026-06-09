import { Injectable, Logger } from '@nestjs/common';
import { SmsSendParams } from './types/notification.types';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendSms(params: SmsSendParams): Promise<boolean> {
    const { phoneNumbers, templateId, templateParams, content } = params;

    try {
      this.logger.log(
        `[SMS Mock] 准备发送短信 - 模板ID: ${templateId}, 手机号: ${phoneNumbers.join(', ')}`,
      );

      if (templateParams) {
        this.logger.log(`[SMS Mock] 模板参数: ${JSON.stringify(templateParams)}`);
      }

      if (content) {
        this.logger.log(`[SMS Mock] 短信内容: ${content}`);
      }

      // TODO: 调用真实第三方短信接口
      // const smsConfig = this.configService.get('sms');
      // const response = await axios.post(smsConfig.apiUrl, {
      //   phoneNumbers,
      //   templateId,
      //   templateParams,
      //   sign: this.generateSignature(phoneNumbers, templateId),
      // });

      this.logger.log(`[SMS Mock] 短信发送成功 - 共 ${phoneNumbers.length} 条`);

      return true;
    } catch (error) {
      this.logger.error(`[SMS Mock] 短信发送失败: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendBatchSms(paramsList: SmsSendParams[]): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const params of paramsList) {
      try {
        await this.sendSms(params);
        success += params.phoneNumbers.length;
      } catch (error) {
        failed += params.phoneNumbers.length;
      }
    }

    return { success, failed };
  }

  private generateSignature(phoneNumbers: string[], templateId: string): string {
    const secret = this.configService.get<string>('sms.secret', '');
    const timestamp = Date.now();
    const signStr = `${phoneNumbers.join(',')}${templateId}${timestamp}${secret}`;
    return Buffer.from(signStr).toString('base64');
  }
}
