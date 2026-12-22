import { Injectable, Logger } from '@nestjs/common';
import { CheckoutCalculationService } from './checkout-calculation.service';
import { CheckoutPreviewDto } from './dto';

/**
 * Checkout preview.
 *
 * Produces a complete, server side calculated summary of an order before
 * payment is taken. A preview never creates an order and never consumes a
 * coupon: it is a read only operation.
 */
@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(private readonly calculationService: CheckoutCalculationService) {}

  async preview(userId: string, dto: CheckoutPreviewDto) {
    const now = new Date();

    const calculation = await this.calculationService.calculate(userId, dto, now);

    const { restaurant, items, address, coupon, total } = calculation;

    const readyAt = new Date(
      (calculation.scheduledAt ?? now).getTime() + (restaurant.preparationTime ?? 30) * 60 * 1000
    );

    this.logger.log(
      `Checkout preview generated for user ${userId} at restaurant ${restaurant.id} (total ${total})`
    );

    return {
      success: true,
      message: 'Checkout preview generated successfully',
      data: {
        isPreview: true,
        orderType: dto.orderType,
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          logo: restaurant.logo,
          addressLine: restaurant.addressLine,
          city: restaurant.city,
          state: restaurant.state,
          phone: restaurant.phone,
          preparationTime: restaurant.preparationTime,
        },
        items,
        address,
        coupon,
        customerNote: dto.customerNote ?? null,
        isScheduled: calculation.isScheduled,
        scheduledTime: calculation.scheduledAt ? calculation.scheduledAt.toISOString() : null,
        estimatedReadyTime: readyAt.toISOString(),
        totals: {
          subtotal: calculation.subtotal,
          deliveryFee: calculation.deliveryFee,
          serviceFee: calculation.serviceFee,
          platformFee: calculation.platformFee,
          tax: calculation.tax,
          discount: calculation.discount,
          total: calculation.total,
          minimumOrder: calculation.minimumOrder,
          meetsMinimumOrder: calculation.subtotal >= calculation.minimumOrder,
        },
      },
    };
  }
}
