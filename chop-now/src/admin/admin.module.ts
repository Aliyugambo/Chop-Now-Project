import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { DatabaseModule } from '@/database/database.module';
import { OrderGatewayModule } from '@/orders/order.gateway.module';

@Module({
  imports: [DatabaseModule, OrderGatewayModule],
  controllers: [AdminController],
})
export class AdminModule {}
