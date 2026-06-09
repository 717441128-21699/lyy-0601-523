import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AlarmController } from './alarm.controller';
import { AlarmService } from './alarm.service';
import { AlarmAuditController } from './alarm-audit.controller';
import { AlarmAuditService } from './alarm-audit.service';
import { PrismaModule } from '@common/prisma/prisma.module';
import { RedisModule } from '@common/redis/redis.module';
import { NotificationModule } from '@modules/notification/notification.module';
import { NotificationService } from '@modules/notification/notification.service';
import { ALARM_SERVICE, NOTIFICATION_SERVICE } from '@common/tokens';

@Module({
  imports: [PrismaModule, RedisModule, ScheduleModule, forwardRef(() => NotificationModule)],
  controllers: [AlarmController, AlarmAuditController],
  providers: [
    AlarmService,
    AlarmAuditService,
    {
      provide: NOTIFICATION_SERVICE,
      useExisting: NotificationService,
    },
    {
      provide: ALARM_SERVICE,
      useExisting: AlarmService,
    },
  ],
  exports: [
    AlarmService,
    {
      provide: ALARM_SERVICE,
      useExisting: AlarmService,
    },
  ],
})
export class AlarmModule {}
