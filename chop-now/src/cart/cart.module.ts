import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartPricingService } from './cart-pricing.service';
import { DatabaseModule } from '@/database/database.module';

@Module({
  imports: [DatabaseModule, ConfigModule],
  controllers: [CartController],
  providers: [CartService, CartPricingService],
  exports: [CartService, CartPricingService],
})
export class CartModule {}
