import { Module } from '@nestjs/common';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { WaterSupplyEventController } from './water-supply-event.controller';
import { WaterSupplyEventService } from './water-supply-event.service';
import { PrismaModule } from '@common/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ReportController, WaterSupplyEventController],
  providers: [ReportService, WaterSupplyEventService],
  exports: [ReportService, WaterSupplyEventService],
})
export class ReportModule {}
