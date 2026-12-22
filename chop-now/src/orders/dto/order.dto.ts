import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  MaxLength,
  ValidateNested,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderType, OrderStatus, PaymentMethod } from '@/common/enums';
import { CheckoutAddressDto, CheckoutItemDto } from '../checkout/dto';

export class CreateOrderDto {
  @ApiProperty({
    enum: OrderType,
    example: OrderType.DELIVERY,
    description: 'Whether the order is delivered or collected',
  })
  @IsEnum(OrderType)
  orderType: OrderType;

  @ApiProperty({
    type: CheckoutAddressDto,
    description:
      'Delivery address. Required for delivery orders. Provide either `addressId` for a saved address or the inline address fields.',
    required: false,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutAddressDto)
  address?: CheckoutAddressDto;

  @ApiProperty({
    type: [CheckoutItemDto],
    description: 'Items to order. When omitted, the items from the customer saved cart are used.',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items?: CheckoutItemDto[];

  @ApiProperty({
    example: 'CHOP10',
    description: 'Coupon code to apply to the order',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  couponCode?: string;

  @ApiProperty({
    example: 'Please call when you arrive at the gate',
    description: 'Note for the restaurant or rider',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  customerNote?: string;

  @ApiProperty({
    example: '2026-10-25T14:00:00.000Z',
    description:
      'ISO 8601 timestamp for a scheduled order. Only available on restaurants that allow scheduling.',
    required: false,
  })
  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.CARD,
    description:
      'How the order is paid for. Cash on delivery orders do not create a payment record until the order is delivered.',
    default: PaymentMethod.CASH,
  })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;
}

export class OrderListQueryDto {
  @ApiProperty({ example: 1, description: 'Page number', required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty({
    example: 20,
    description: 'Number of orders per page',
    required: false,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({
    enum: OrderStatus,
    example: OrderStatus.PENDING,
    description: 'Filter by order status',
    required: false,
  })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiProperty({
    enum: OrderType,
    example: OrderType.DELIVERY,
    description: 'Filter by order type',
    required: false,
  })
  @IsOptional()
  @IsEnum(OrderType)
  orderType?: OrderType;

  @ApiProperty({
    example: 'restaurant-uuid',
    description: 'Filter by restaurant',
    required: false,
  })
  @IsOptional()
  @IsString()
  restaurantId?: string;

  @ApiProperty({
    example: '2026-10-01T00:00:00.000Z',
    description: 'Only orders created on or after this date',
    required: false,
  })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiProperty({
    example: '2026-10-31T23:59:59.000Z',
    description: 'Only orders created on or before this date',
    required: false,
  })
  @IsOptional()
  @IsString()
  to?: string;

  @ApiProperty({
    example: 'CHP-20260930',
    description: 'Search by order number',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  search?: string;

  @ApiProperty({
    example: 'createdAt',
    description:
      'Sort field: createdAt (newest first), createdAt_asc (oldest first), total (highest first) or total_asc (lowest first)',
    required: false,
    default: 'createdAt',
  })
  @IsOptional()
  @IsString()
  sort?: string;
}

export class CancelOrderDto {
  @ApiProperty({
    example: 'Changed my mind',
    description: 'Reason for cancelling the order',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
