import { Module } from '@nestjs/common';
import { DutyRosterController } from './duty-roster.controller';
import { DutyRosterService } from './duty-roster.service';
import { DutyContactController } from './duty-contact.controller';
import { DutyContactService } from './duty-contact.service';
import { PrismaModule } from '@common/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DutyRosterController, DutyContactController],
  providers: [DutyRosterService, DutyContactService],
  exports: [DutyRosterService, DutyContactService],
})
export class DutyModule {}
