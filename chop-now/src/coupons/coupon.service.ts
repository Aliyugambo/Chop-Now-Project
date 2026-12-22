import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

export interface ResolvedCoupon {
  id: string;
  code: string;
  type: string;
  value: number;
  discount: number;
  description: string | null;
}

@Injectable()
export class CouponService {
  private readonly logger = new Logger(CouponService.name);

  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Validates a coupon against the current cart and returns the discount it
   * grants. No coupon usage is recorded: a preview never consumes a coupon.
   *
   * @throws NotFoundException when the coupon code does not exist
   * @throws BadRequestException when the coupon cannot be applied
   */
  async resolveCoupon(
    code: string,
    restaurantId: string,
    subtotal: number,
    userId: string,
    now: Date = new Date()
  ): Promise<ResolvedCoupon> {
    const normalizedCode = code.trim().toUpperCase();

    const coupon = await this.prismaService.coupon.findUnique({
      where: { code: normalizedCode },
    });

    if (!coupon) {
      throw new NotFoundException('Invalid coupon code');
    }

    if (!coupon.isActive) {
      throw new BadRequestException('This coupon is no longer active');
    }

    if (coupon.startsAt > now) {
      throw new BadRequestException('This coupon is not valid yet');
    }

    if (coupon.expiresAt < now) {
      throw new BadRequestException('This coupon has expired');
    }

    if (coupon.restaurantId && coupon.restaurantId !== restaurantId) {
      throw new BadRequestException('This coupon is not valid for the selected restaurant');
    }

    if (subtotal < coupon.minimumOrder) {
      throw new BadRequestException(
        `This coupon requires a minimum order of ${coupon.minimumOrder}`
      );
    }

    if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
      throw new BadRequestException('This coupon has reached its usage limit');
    }

    if (coupon.perUserLimit !== null) {
      const userUsageCount = await this.prismaService.couponUsage.count({
        where: { couponId: coupon.id, userId },
      });

      if (userUsageCount >= coupon.perUserLimit) {
        throw new BadRequestException('You have reached the usage limit for this coupon');
      }
    }

    const discount = this.calculateDiscount(coupon, subtotal);

    if (discount <= 0) {
      throw new BadRequestException('This coupon does not apply to this order');
    }

    this.logger.log(
      `Coupon ${coupon.code} applied for user ${userId} with a discount of ${discount}`
    );

    return {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount,
      description: coupon.description,
    };
  }

  private calculateDiscount(coupon: any, subtotal: number): number {
    let discount: number;

    if (coupon.type === 'FIXED') {
      discount = coupon.value;
    } else {
      discount = (subtotal * coupon.value) / 100;
    }

    if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    discount = Math.min(discount, subtotal);

    return parseFloat(discount.toFixed(2));
  }
}
