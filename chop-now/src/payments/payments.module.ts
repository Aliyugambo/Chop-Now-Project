import { Module } from '@nestjs/common';
import { PaymentsController, OrderRefundsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { DatabaseModule } from '@/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [PaymentsController, OrderRefundsController],
  providers: [PaymentsService],
})
export class PaymentsModule {}
