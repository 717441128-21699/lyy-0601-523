import { Injectable, Logger } from '@nestjs/common';
import { AppMessageSendParams } from './types/notification.types';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppMessageService {
  private readonly logger = new Logger(AppMessageService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendAppMessage(params: AppMessageSendParams): Promise<boolean> {
    const { userIds, title, content, extra } = params;

    try {
      this.logger.log(
        `[APP Message Mock] 准备推送应用消息 - 用户数: ${userIds.length}, 标题: ${title}`,
      );

      this.logger.log(`[APP Message Mock] 消息内容: ${content}`);

      if (extra) {
        this.logger.log(`[APP Message Mock] 额外数据: ${JSON.stringify(extra)}`);
      }

      // TODO: 调用真实巡检 App 推送接口
      // const pushConfig = this.configService.get('push');
      // const response = await axios.post(pushConfig.apiUrl, {
      //   userIds,
      //   title,
      //   content,
      //   extra,
      //   platform: 'inspection_app',
      // });

      this.logger.log(`[APP Message Mock] 应用消息推送成功 - 共 ${userIds.length} 用户`);

      return true;
    } catch (error) {
      this.logger.error(`[APP Message Mock] 应用消息推送失败: ${error.message}`, error.stack);
      throw error;
    }
  }

  async sendBatchAppMessage(
    paramsList: AppMessageSendParams[],
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const params of paramsList) {
      try {
        await this.sendAppMessage(params);
        success += params.userIds.length;
      } catch (error) {
        failed += params.userIds.length;
      }
    }

    return { success, failed };
  }

  async sendToAll(title: string, _content: string, _extra?: Record<string, any>): Promise<boolean> {
    try {
      this.logger.log(`[APP Message Mock] 准备推送全员广播消息 - 标题: ${title}`);

      // TODO: 调用全员推送接口
      // const pushConfig = this.configService.get('push');
      // const response = await axios.post(pushConfig.broadcastUrl, {
      //   title,
      //   content,
      //   extra,
      // });

      this.logger.log(`[APP Message Mock] 全员广播消息推送成功`);

      return true;
    } catch (error) {
      this.logger.error(`[APP Message Mock] 全员广播消息推送失败: ${error.message}`, error.stack);
      throw error;
    }
  }
}
