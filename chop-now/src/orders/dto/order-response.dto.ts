import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus, OrderType, PaymentMethod, PaymentStatus, VendorStatus } from '@/common/enums';

export class OrderItemModifierResponseDto {
  @ApiProperty({ example: 'modifier-group-uuid' })
  modifierGroupId: string;

  @ApiProperty({ example: 'Crust Size' })
  modifierGroupName: string;

  @ApiProperty({ example: 'modifier-uuid' })
  modifierId: string;

  @ApiProperty({ example: 'Thick' })
  modifierName: string;

  @ApiProperty({ example: 500.0 })
  priceAdjustment: number;
}

export class OrderItemResponseDto {
  @ApiProperty({ example: 'order-item-uuid' })
  id: string;

  @ApiProperty({ example: 'menu-item-uuid' })
  menuItemId: string;

  @ApiProperty({ example: 'Margherita Pizza' })
  name: string;

  @ApiProperty({ example: 'Classic Margherita with fresh basil', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'https://example.com/pizza.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 5000.0, description: 'Base price per unit at order time' })
  unitPrice: number;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 500.0 })
  modifiersTotal: number;

  @ApiProperty({ example: 11000.0 })
  totalPrice: number;

  @ApiProperty({ type: [OrderItemModifierResponseDto] })
  modifiers: OrderItemModifierResponseDto[];
}

export class OrderTotalsResponseDto {
  @ApiProperty({ example: 10000.0 })
  subtotal: number;

  @ApiProperty({ example: 200.0 })
  deliveryFee: number;

  @ApiProperty({ example: 500.0 })
  serviceFee: number;

  @ApiProperty({ example: 200.0 })
  platformFee: number;

  @ApiProperty({ example: 750.0 })
  tax: number;

  @ApiProperty({ example: 0.0 })
  discount: number;

  @ApiProperty({ example: 11650.0 })
  total: number;
}

export class OrderRestaurantResponseDto {
  @ApiProperty({ example: 'restaurant-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger Palace' })
  name: string;

  @ApiProperty({ example: 'burger-palace-lagos' })
  slug: string;

  @ApiProperty({ example: 'https://example.com/logo.png', nullable: true })
  logo: string | null;

  @ApiProperty({ example: '+2348012345678', nullable: true })
  phone: string | null;
}

export class OrderAddressResponseDto {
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

export class OrderPaymentResponseDto {
  @ApiProperty({ example: 'payment-uuid' })
  id: string;

  @ApiProperty({ example: 11650.0 })
  amount: number;

  @ApiProperty({ example: 'NGN' })
  currency: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CARD })
  method: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.PENDING })
  status: PaymentStatus;

  @ApiProperty({ example: 'ref-abc123', nullable: true })
  reference: string | null;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z', nullable: true })
  paidAt: Date | null;
}

export class OrderStatusHistoryResponseDto {
  @ApiProperty({ example: 'status-uuid' })
  id: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status: OrderStatus;

  @ApiProperty({ example: 'Order placed', nullable: true })
  note: string | null;

  @ApiProperty({ example: 'user-uuid', nullable: true })
  changedBy: string | null;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;
}

export class OrderResponseDto {
  @ApiProperty({ example: 'order-uuid' })
  id: string;

  @ApiProperty({
    example: 'CHP-20260930-000001',
    description: 'Human readable order number',
  })
  orderNumber: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status: OrderStatus;

  @ApiProperty({ enum: VendorStatus, example: VendorStatus.PENDING })
  vendorStatus: VendorStatus;

  @ApiProperty({ enum: OrderType, example: OrderType.DELIVERY })
  orderType: OrderType;

  @ApiProperty({ type: OrderRestaurantResponseDto })
  restaurant: OrderRestaurantResponseDto;

  @ApiProperty({ type: [OrderItemResponseDto] })
  items: OrderItemResponseDto[];

  @ApiProperty({ type: OrderTotalsResponseDto })
  totals: OrderTotalsResponseDto;

  @ApiProperty({ type: OrderAddressResponseDto, nullable: true })
  address: OrderAddressResponseDto | null;

  @ApiProperty({ example: 'CHOP10', nullable: true })
  couponCode: string | null;

  @ApiProperty({ example: 'Please call when you arrive at the gate', nullable: true })
  customerNote: string | null;

  @ApiProperty({ example: false })
  isScheduled: boolean;

  @ApiProperty({ example: '2026-10-25T14:00:00.000Z', nullable: true })
  scheduledTime: Date | null;

  @ApiProperty({ type: [OrderStatusHistoryResponseDto] })
  statusHistory: OrderStatusHistoryResponseDto[];

  @ApiProperty({ type: [OrderPaymentResponseDto] })
  payments: OrderPaymentResponseDto[];

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z', nullable: true })
  cancelledAt: Date | null;

  @ApiProperty({ example: 'Changed my mind', nullable: true })
  cancellationReason: string | null;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class PaginatedOrdersResponseDto {
  @ApiProperty({ type: [OrderResponseDto] })
  data: OrderResponseDto[];

  @ApiProperty({
    example: { page: 1, limit: 20, total: 100, totalPages: 5 },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
