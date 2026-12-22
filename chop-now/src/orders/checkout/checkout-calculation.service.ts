import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { ConfigService } from '@nestjs/config';
import { OrderType } from '@/common/enums';
import { haversineDistance } from '@/common/utils/geo.util';
import { CartPricingService } from '@/cart/cart-pricing.service';
import { OperatingHoursService } from '@/restaurants/operating-hours/operating-hours.service';
import { CouponService, ResolvedCoupon } from '@/coupons/coupon.service';

export interface ResolvedAddress {
  recipientName: string;
  recipientPhone: string;
  addressLine: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
}

export interface CheckoutInput {
  orderType: OrderType;
  address?: any;
  items?: any[];
  couponCode?: string;
  scheduledTime?: string;
}

export interface CheckoutCalculation {
  restaurant: any;
  cartId: string | null;
  usesPersistedCart: boolean;
  items: any[];
  subtotal: number;
  address: ResolvedAddress | null;
  deliveryFee: number;
  minimumOrder: number;
  coupon: ResolvedCoupon | null;
  discount: number;
  serviceFee: number;
  platformFee: number;
  tax: number;
  total: number;
  scheduledAt: Date | null;
  isScheduled: boolean;
}

/**
 * Shared validation and price calculation for the order lifecycle.
 *
 * Both the checkout preview and the order creation run through this service so
 * a customer is always quoted, and then charged, the same amount. Prices are
 * always read from the database: a client supplied total is never accepted.
 */
@Injectable()
export class CheckoutCalculationService {
  private readonly logger = new Logger(CheckoutCalculationService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
    private readonly pricingService: CartPricingService,
    private readonly operatingHoursService: OperatingHoursService,
    private readonly couponService: CouponService
  ) {}

  async calculate(
    userId: string,
    dto: CheckoutInput,
    now: Date = new Date()
  ): Promise<CheckoutCalculation> {
    const { rows, restaurantId, cartId, usesPersistedCart } = await this.resolveCartItems(
      userId,
      dto
    );

    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.status !== 'ACTIVE') {
      throw new BadRequestException('This restaurant is not currently available for orders');
    }

    if (!restaurant.isOpen) {
      throw new BadRequestException('This restaurant is currently closed');
    }

    if (dto.orderType === OrderType.DELIVERY && !restaurant.isDeliveryAvailable) {
      throw new BadRequestException(
        'This restaurant does not offer delivery. Choose pickup instead.'
      );
    }

    if (dto.orderType === OrderType.PICKUP && !restaurant.isPickupAvailable) {
      throw new BadRequestException(
        'This restaurant does not offer pickup. Choose delivery instead.'
      );
    }

    const scheduledAt = this.resolveScheduledTime(dto.scheduledTime, restaurant, now);

    const openState = await this.operatingHoursService.getOpenState(
      restaurant.id,
      scheduledAt ?? now
    );

    if (!openState.isOpen) {
      throw new BadRequestException(
        scheduledAt
          ? 'The restaurant is closed at the selected delivery time'
          : 'The restaurant is currently closed'
      );
    }

    const { items, subtotal } = await this.pricingService.priceItems(rows);

    const address = await this.resolveAddress(userId, dto);

    const { deliveryFee, minimumOrder } = await this.resolveDelivery(
      restaurant,
      address,
      dto.orderType
    );

    if (subtotal < minimumOrder) {
      throw new BadRequestException(
        `The minimum order for this restaurant is ${minimumOrder}. Your order subtotal is ${subtotal}.`
      );
    }

    let discount = 0;
    let coupon: ResolvedCoupon | null = null;

    if (dto.couponCode) {
      const resolved = await this.couponService.resolveCoupon(
        dto.couponCode,
        restaurant.id,
        subtotal,
        userId,
        now
      );

      discount = resolved.discount;
      coupon = resolved;
    }

    const serviceFee = this.pricingService.round(
      subtotal * this.getRate('app.serviceFeeRate', 0.05)
    );

    const platformFee = this.pricingService.round(
      subtotal * this.getRate('app.platformFeeRate', 0.02)
    );

    const tax = this.pricingService.round(
      (subtotal - discount) * this.getRate('app.taxRate', 0.075)
    );

    const total = this.pricingService.round(
      subtotal + deliveryFee + serviceFee + platformFee + tax - discount
    );

    return {
      restaurant,
      cartId,
      usesPersistedCart,
      items,
      subtotal: this.pricingService.round(subtotal),
      address,
      deliveryFee,
      minimumOrder,
      coupon,
      discount,
      serviceFee,
      platformFee,
      tax,
      total,
      scheduledAt,
      isScheduled: scheduledAt !== null,
    };
  }

  /**
   * Resolves the items to be ordered, either from the request body or from
   * the customer saved cart, together with the restaurant they belong to.
   */
  private async resolveCartItems(userId: string, dto: CheckoutInput) {
    if (dto.items && dto.items.length > 0) {
      const menuItems = await this.prismaService.menuItem.findMany({
        where: { id: { in: dto.items.map((item) => item.menuItemId) } },
        select: { id: true, restaurantId: true },
      });

      if (menuItems.length === 0) {
        throw new NotFoundException('None of the selected menu items exist');
      }

      const restaurantIds = new Set(menuItems.map((item) => item.restaurantId));

      if (restaurantIds.size > 1) {
        throw new BadRequestException('All items must belong to the same restaurant');
      }

      return {
        rows: dto.items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          selectedModifiers: item.selectedModifiers ?? [],
        })),
        restaurantId: Array.from(restaurantIds)[0],
        cartId: null,
        usesPersistedCart: false,
      };
    }

    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart || !cart.items || cart.items.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    if (!cart.restaurantId) {
      throw new BadRequestException('Your cart is empty');
    }

    return {
      rows: cart.items.map((item: any) => ({
        id: item.id,
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        selectedModifiers: (item.selectedModifiers as any[] | null) ?? [],
      })),
      restaurantId: cart.restaurantId,
      cartId: cart.id,
      usesPersistedCart: true,
    };
  }

  private resolveScheduledTime(
    scheduledTime: string | undefined,
    restaurant: any,
    now: Date
  ): Date | null {
    if (!scheduledTime) {
      return null;
    }

    if (!restaurant.allowsScheduling) {
      throw new BadRequestException('This restaurant does not support scheduled orders');
    }

    const parsed = new Date(scheduledTime);

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Invalid scheduled time');
    }

    const leadMinutes = this.getNumber('app.minScheduledLeadMinutes', 30);
    const advanceHours = this.getNumber('app.maxScheduledAdvanceHours', 72);

    const earliest = new Date(now.getTime() + leadMinutes * 60 * 1000);
    const latest = new Date(now.getTime() + advanceHours * 60 * 60 * 1000);

    if (parsed < earliest) {
      throw new BadRequestException(
        `Scheduled time must be at least ${leadMinutes} minutes from now`
      );
    }

    if (parsed > latest) {
      throw new BadRequestException(
        `Scheduled time cannot be more than ${advanceHours} hours from now`
      );
    }

    return parsed;
  }

  private async resolveAddress(
    userId: string,
    dto: CheckoutInput
  ): Promise<ResolvedAddress | null> {
    if (!dto.address) {
      if (dto.orderType === OrderType.DELIVERY) {
        throw new BadRequestException('A delivery address is required');
      }

      return null;
    }

    if (dto.address.addressId) {
      const address = await this.prismaService.address.findFirst({
        where: {
          id: dto.address.addressId,
          userId,
          deletedAt: null,
        },
      });

      if (!address) {
        throw new NotFoundException('Address not found');
      }

      return {
        recipientName: address.recipientName,
        recipientPhone: address.recipientPhone,
        addressLine: address.addressLine,
        city: address.city,
        state: address.state,
        latitude: address.latitude,
        longitude: address.longitude,
      };
    }

    const required: [string, string | undefined][] = [
      ['recipientName', dto.address.recipientName],
      ['recipientPhone', dto.address.recipientPhone],
      ['addressLine', dto.address.addressLine],
      ['city', dto.address.city],
      ['state', dto.address.state],
    ];

    for (const [field, value] of required) {
      if (!value) {
        throw new BadRequestException(`${field} is required for delivery`);
      }
    }

    return {
      recipientName: dto.address.recipientName!,
      recipientPhone: dto.address.recipientPhone!,
      addressLine: dto.address.addressLine!,
      city: dto.address.city!,
      state: dto.address.state!,
      latitude: dto.address.latitude ?? null,
      longitude: dto.address.longitude ?? null,
    };
  }

  /**
   * Resolves the delivery fee and the applicable minimum order requirement.
   * Delivery zones override the restaurant defaults when the address falls
   * inside one of them.
   */
  private async resolveDelivery(
    restaurant: any,
    address: ResolvedAddress | null,
    orderType: OrderType
  ): Promise<{ deliveryFee: number; minimumOrder: number }> {
    if (orderType === OrderType.PICKUP) {
      return {
        deliveryFee: 0,
        minimumOrder: this.pricingService.round(restaurant.minimumOrder ?? 0),
      };
    }

    const zones = await this.prismaService.deliveryZone.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
    });

    if (zones.length === 0) {
      return {
        deliveryFee: this.pricingService.round(restaurant.deliveryFee ?? 0),
        minimumOrder: this.pricingService.round(restaurant.minimumOrder ?? 0),
      };
    }

    const latitude = address?.latitude;
    const longitude = address?.longitude;

    if (latitude == null || longitude == null) {
      throw new BadRequestException(
        'Delivery address coordinates are required to calculate the delivery fee'
      );
    }

    let matchedZone: any = null;
    let minDistance = Infinity;

    for (const zone of zones) {
      const distance = haversineDistance(
        latitude,
        longitude,
        zone.centerLatitude,
        zone.centerLongitude
      );

      if (distance <= zone.radiusKm && distance < minDistance) {
        minDistance = distance;
        matchedZone = zone;
      }
    }

    if (!matchedZone) {
      throw new BadRequestException('Delivery is not available to this address');
    }

    return {
      deliveryFee: this.pricingService.round(matchedZone.deliveryFee),
      minimumOrder: this.pricingService.round(matchedZone.minimumOrder ?? 0),
    };
  }

  getRate(key: string, fallback: number): number {
    const value = this.configService.get<number>(key);
    return typeof value === 'number' && !Number.isNaN(value) ? value : fallback;
  }

  getNumber(key: string, fallback: number): number {
    const value = this.configService.get<number>(key);
    return typeof value === 'number' && !Number.isNaN(value) ? value : fallback;
  }
}
