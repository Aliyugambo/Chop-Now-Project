import { Module } from '@nestjs/common';
import { CouponController, VendorCouponController } from './coupon.controller';
import { CouponService } from './coupon.service';
import { DatabaseModule } from '@/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [CouponController, VendorCouponController],
  providers: [CouponService],
  exports: [CouponService],
})
export class CouponModule {}
