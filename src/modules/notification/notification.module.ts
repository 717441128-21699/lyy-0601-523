import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationController } from './notification.controller';
import { SubscriptionController } from './subscription.controller';
import { CredentialController } from './credential.controller';
import { NotificationService } from './notification.service';
import { SubscriptionService } from './subscription.service';
import { CredentialService } from './credential.service';
import { SmsService } from './sms.service';
import { AppMessageService } from './app-message.service';
import { PrismaModule } from '@common/prisma/prisma.module';
import { RedisModule } from '@common/redis/redis.module';
import { DutyModule } from '@modules/duty/duty.module';
import { DutyRosterService } from '@modules/duty/duty-roster.service';
import { NOTIFICATION_SERVICE, DUTY_SERVICE } from '@common/tokens';

@Module({
  imports: [PrismaModule, RedisModule, ScheduleModule, forwardRef(() => DutyModule)],
  controllers: [NotificationController, SubscriptionController, CredentialController],
  providers: [
    NotificationService,
    SubscriptionService,
    CredentialService,
    SmsService,
    AppMessageService,
    {
      provide: NOTIFICATION_SERVICE,
      useExisting: NotificationService,
    },
    {
      provide: DUTY_SERVICE,
      useExisting: DutyRosterService,
    },
  ],
  exports: [
    NotificationService,
    CredentialService,
    {
      provide: NOTIFICATION_SERVICE,
      useExisting: NotificationService,
    },
  ],
})
export class NotificationModule {}
