import { ApiProperty } from '@nestjs/swagger';
import { OrderType } from '@/common/enums';
import { CartItemResponseDto } from '@/cart/dto';

export class CheckoutRestaurantDto {
  @ApiProperty({ example: 'restaurant-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger Palace' })
  name: string;

  @ApiProperty({ example: 'burger-palace-lagos' })
  slug: string;

  @ApiProperty({ example: 'https://example.com/logo.png', nullable: true })
  logo: string | null;

  @ApiProperty({ example: '123 Main Street, Lekki Phase 1' })
  addressLine: string;

  @ApiProperty({ example: 'Lagos' })
  city: string;

  @ApiProperty({ example: 'Lagos' })
  state: string;

  @ApiProperty({ example: '+2348012345678', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 25, description: 'Estimated preparation time in minutes' })
  preparationTime: number;
}

export class CheckoutAddressSummaryDto {
  @ApiProperty({ example: 'John Doe' })
  recipientName: string;

  @ApiProperty({ example: '+2348012345678' })
  recipientPhone: string;

  @ApiProperty({ example: '123 Main Street, Lekki Phase 1' })
  addressLine: string;

  @ApiProperty({ example: 'Lagos' })
  city: string;

  @ApiProperty({ example: 'Lagos' })
  state: string;

  @ApiProperty({ example: 6.4541, nullable: true })
  latitude: number | null;

  @ApiProperty({ example: 3.4763, nullable: true })
  longitude: number | null;
}

export class CheckoutCouponDto {
  @ApiProperty({ example: 'coupon-uuid' })
  id: string;

  @ApiProperty({ example: 'CHOP10' })
  code: string;

  @ApiProperty({ example: 'PERCENTAGE' })
  type: string;

  @ApiProperty({ example: 10 })
  value: number;

  @ApiProperty({ example: 1000.0, description: 'Discount granted by the coupon' })
  discount: number;

  @ApiProperty({ example: '10% off your first order', nullable: true })
  description: string | null;
}

export class CheckoutTotalsDto {
  @ApiProperty({ example: 10000.0, description: 'Sum of all item totals' })
  subtotal: number;

  @ApiProperty({ example: 200.0, description: 'Delivery fee, zero for pickup orders' })
  deliveryFee: number;

  @ApiProperty({ example: 500.0, description: 'Service fee charged by the platform' })
  serviceFee: number;

  @ApiProperty({ example: 200.0, description: 'Platform fee charged by the platform' })
  platformFee: number;

  @ApiProperty({ example: 750.0, description: 'Tax applied to the discounted subtotal' })
  tax: number;

  @ApiProperty({ example: 1000.0, description: 'Total discount applied' })
  discount: number;

  @ApiProperty({
    example: 10450.0,
    description: 'subtotal + deliveryFee + serviceFee + platformFee + tax - discount',
  })
  total: number;

  @ApiProperty({ example: 1000.0, description: 'Minimum order requirement that applies' })
  minimumOrder: number;

  @ApiProperty({ example: true, description: 'Whether the subtotal meets the minimum order' })
  meetsMinimumOrder: boolean;
}

export class CheckoutPreviewResponseDto {
  @ApiProperty({
    example: true,
    description: 'Always true. A preview never creates an order.',
  })
  isPreview: boolean;

  @ApiProperty({ enum: OrderType, example: OrderType.DELIVERY })
  orderType: OrderType;

  @ApiProperty({ type: CheckoutRestaurantDto })
  restaurant: CheckoutRestaurantDto;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({ type: CheckoutAddressSummaryDto, nullable: true })
  address: CheckoutAddressSummaryDto | null;

  @ApiProperty({ type: CheckoutCouponDto, nullable: true })
  coupon: CheckoutCouponDto | null;

  @ApiProperty({ example: 'Please call when you arrive at the gate', nullable: true })
  customerNote: string | null;

  @ApiProperty({ example: false })
  isScheduled: boolean;

  @ApiProperty({ example: '2026-10-25T14:00:00.000Z', nullable: true })
  scheduledTime: string | null;

  @ApiProperty({
    example: '2026-10-25T14:25:00.000Z',
    description: 'Estimated time the order will be ready',
    nullable: true,
  })
  estimatedReadyTime: string | null;

  @ApiProperty({ type: CheckoutTotalsDto })
  totals: CheckoutTotalsDto;
}
