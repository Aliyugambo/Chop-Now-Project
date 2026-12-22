import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { UserProfileModule } from './users/user-profile.module';
import { AddressModule } from './users/addresses/address.module';
import { RestaurantModule } from './restaurants/restaurant.module';
import { RestaurantManagementModule } from './restaurants/management/restaurant-management.module';
import { OperatingHoursModule } from './restaurants/operating-hours/operating-hours.module';
import { DeliveryZoneModule } from './restaurants/delivery-zones/delivery-zone.module';
import { MenuModule } from './restaurants/menu/menu.module';
import { CartModule } from './cart/cart.module';
import { CouponModule } from './coupons/coupon.module';
import { CheckoutModule } from './orders/checkout/checkout.module';
import { OrderModule } from './orders/order.module';
import { RidersModule } from './riders/riders.module';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { TrackingModule } from './tracking/tracking.module';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsModule } from './notifications/notifications.module';
import { WalletModule } from './wallet/wallet.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { FavoritesModule } from './favorites/favorites.module';
import { ReservationsModule } from './reservations/reservations.module';
import { QrTablesModule } from './qr-tables/qr-tables.module';
import { GroupOrdersModule } from './group-orders/group-orders.module';
import { VendorDashboardModule } from './vendor-dashboard/vendor-dashboard.module';
import { SupportModule } from './support/support.module';
import { AuditModule } from './audit/audit.module';
import { PaymentsModule } from './payments/payments.module';
import { UploadsModule } from './uploads/uploads.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),
    DatabaseModule,
    RedisModule,
    BullModule.forRoot({ connection: { host: process.env.REDIS_HOST || "localhost", port: parseInt(process.env.REDIS_PORT || '6379', 10), password: process.env.REDIS_PASSWORD } }),
    HealthModule,
    AuthModule,
    AdminModule,
    UserProfileModule,
    AddressModule,
    RestaurantModule,
    RestaurantManagementModule,
    OperatingHoursModule,
    DeliveryZoneModule,
    MenuModule,
    CartModule,
    CouponModule,
    CheckoutModule,
    OrderModule,
    RidersModule,
    DeliveriesModule,
    TrackingModule,
    NotificationsModule,
    WalletModule,
    LoyaltyModule,
    FavoritesModule,
    ReservationsModule,
    QrTablesModule,
    GroupOrdersModule,
    VendorDashboardModule,
    SupportModule,
    AuditModule,
    PaymentsModule,
    UploadsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule {}
