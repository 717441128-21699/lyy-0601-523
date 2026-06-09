import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '@common/prisma/prisma.module';
import { RedisModule } from '@common/redis/redis.module';
import { AuthModule } from '@modules/auth/auth.module';
import { AlarmModule } from '@modules/alarm/alarm.module';
import { DeviceModule } from '@modules/device/device.module';
import { MonitoringModule } from '@modules/monitoring/monitoring.module';
import { WorkorderModule } from '@modules/workorder/workorder.module';
import { DutyModule } from '@modules/duty/duty.module';
import { ReportModule } from '@modules/report/report.module';
import { NotificationModule } from '@modules/notification/notification.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    RedisModule,
    AuthModule,
    AlarmModule,
    DeviceModule,
    MonitoringModule,
    WorkorderModule,
    DutyModule,
    ReportModule,
    NotificationModule,
  ],
})
export class AppModule {}
