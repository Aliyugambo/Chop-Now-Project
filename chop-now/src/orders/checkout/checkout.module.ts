import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { CheckoutCalculationService } from './checkout-calculation.service';
import { DatabaseModule } from '@/database/database.module';
import { CartModule } from '@/cart/cart.module';
import { CouponModule } from '@/coupons/coupon.module';
import { OperatingHoursModule } from '@/restaurants/operating-hours/operating-hours.module';

@Module({
  imports: [DatabaseModule, ConfigModule, CartModule, CouponModule, OperatingHoursModule],
  controllers: [CheckoutController],
  providers: [CheckoutService, CheckoutCalculationService],
  exports: [CheckoutService, CheckoutCalculationService],
})
export class CheckoutModule {}
