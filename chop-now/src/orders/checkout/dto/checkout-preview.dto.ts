import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  Min,
  Max,
  IsArray,
  IsOptional,
  IsEnum,
  IsLatitude,
  IsLongitude,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderType } from '@/common/enums';

export class CheckoutModifierSelectionDto {
  @ApiProperty({
    example: 'modifier-group-uuid',
    description: 'The modifier group ID that the selections belong to',
  })
  @IsString()
  modifierGroupId: string;

  @ApiProperty({
    example: ['modifier-uuid-1', 'modifier-uuid-2'],
    description: 'Array of modifier IDs selected from this group',
  })
  @IsArray()
  @IsString({ each: true })
  modifierIds: string[];
}

export class CheckoutItemDto {
  @ApiProperty({
    example: 'menu-item-uuid',
    description: 'The menu item to order',
  })
  @IsString()
  menuItemId: string;

  @ApiProperty({
    example: 2,
    description: 'Quantity of this item to order',
    minimum: 1,
    maximum: 99,
  })
  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;

  @ApiProperty({
    type: [CheckoutModifierSelectionDto],
    description: 'Selected modifiers for this item',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CheckoutModifierSelectionDto)
  selectedModifiers?: CheckoutModifierSelectionDto[];
}

export class CheckoutAddressDto {
  @ApiProperty({
    example: 'addr-uuid',
    description:
      'ID of a saved address belonging to the customer. When provided, the other address fields are ignored and the saved address is used.',
    required: false,
  })
  @IsOptional()
  @IsString()
  addressId?: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'Recipient full name',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  recipientName?: string;

  @ApiProperty({
    example: '+2348012345678',
    description: 'Recipient phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  recipientPhone?: string;

  @ApiProperty({
    example: '123 Main Street, Lekki Phase 1',
    description: 'Full address line',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  addressLine?: string;

  @ApiProperty({
    example: 'Lagos',
    description: 'City name',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiProperty({
    example: 'Lagos',
    description: 'State name',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({
    example: 6.4541,
    description: 'Latitude coordinate, required to match a delivery zone',
    required: false,
  })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({
    example: 3.4763,
    description: 'Longitude coordinate, required to match a delivery zone',
    required: false,
  })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}

export class CheckoutPreviewDto {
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
}
