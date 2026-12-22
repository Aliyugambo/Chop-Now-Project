import { Module } from '@nestjs/common';
import { VendorDashboardController } from './vendor-dashboard.controller';
import { VendorDashboardService } from './vendor-dashboard.service';
import { DatabaseModule } from '@/database/database.module';
import { OrderGatewayModule } from '@/orders/order.gateway.module';
@Module({ imports:[DatabaseModule, OrderGatewayModule], controllers:[VendorDashboardController], providers:[VendorDashboardService] })
export class VendorDashboardModule {}
