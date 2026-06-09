import { Module, forwardRef } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { WorkorderController } from './workorder.controller';
import { WorkorderService } from './workorder.service';
import { WorkorderLogController } from './workorder-log.controller';
import { WorkorderLogService } from './workorder-log.service';
import { PrismaModule } from '@common/prisma/prisma.module';
import { NotificationModule } from '@modules/notification/notification.module';
import { NotificationService } from '@modules/notification/notification.service';
import { NOTIFICATION_SERVICE } from '@common/tokens';

@Module({
  imports: [PrismaModule, ScheduleModule, forwardRef(() => NotificationModule)],
  controllers: [WorkorderController, WorkorderLogController],
  providers: [
    WorkorderService,
    WorkorderLogService,
    {
      provide: NOTIFICATION_SERVICE,
      useExisting: NotificationService,
    },
  ],
  exports: [WorkorderService, WorkorderLogService],
})
export class WorkorderModule {}
