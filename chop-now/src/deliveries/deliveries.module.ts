import { Module } from '@nestjs/common';
import { DeliveriesController } from './deliveries.controller';
import { DeliveriesService } from './deliveries.service';
import { DatabaseModule } from '@/database/database.module';
import { OrderGatewayModule } from '@/orders/order.gateway.module';
@Module({ imports:[DatabaseModule, OrderGatewayModule], controllers:[DeliveriesController], providers:[DeliveriesService] })
export class DeliveriesModule {}
