import { Module } from '@nestjs/common';
import { DeviceController } from './device.controller';
import { DeviceService } from './device.service';
import { DeviceThresholdController } from './device-threshold.controller';
import { DeviceThresholdService } from './device-threshold.service';
import { DeviceDataController } from './device-data.controller';
import { DeviceDataService } from './device-data.service';
import { PrismaModule } from '@common/prisma/prisma.module';
import { AlarmModule } from '@modules/alarm/alarm.module';

@Module({
  imports: [PrismaModule, AlarmModule],
  controllers: [DeviceController, DeviceThresholdController, DeviceDataController],
  providers: [DeviceService, DeviceThresholdService, DeviceDataService],
  exports: [DeviceService, DeviceThresholdService, DeviceDataService],
})
export class DeviceModule {}
