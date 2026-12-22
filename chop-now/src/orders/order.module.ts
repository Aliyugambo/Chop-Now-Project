import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { CheckoutModule } from './checkout/checkout.module';
import { DatabaseModule } from '@/database/database.module';
import { OrderGatewayModule } from './order.gateway.module';

@Module({
  imports: [DatabaseModule, CheckoutModule, OrderGatewayModule],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
