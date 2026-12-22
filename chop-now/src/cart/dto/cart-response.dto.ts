import { ApiProperty } from '@nestjs/swagger';
import { ModifierSelectionDto } from './cart.dto';

export class ModifierDetailDto {
  @ApiProperty({ example: 'modifier-uuid' })
  id: string;

  @ApiProperty({ example: 'Thin Crust' })
  name: string;

  @ApiProperty({ example: 'Thin and crispy crust', nullable: true })
  description: string | null;

  @ApiProperty({ example: 500.0, description: 'Price adjustment added to base price' })
  priceAdjustment: number;

  @ApiProperty({ example: 'https://example.com/img.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: 0 })
  displayOrder: number;
}

export class CartItemModifierGroupDto {
  @ApiProperty({ example: 'modifier-group-uuid' })
  modifierGroupId: string;

  @ApiProperty({ example: 'Crust Size' })
  name: string;

  @ApiProperty({ example: 'SINGLE' })
  selectionMode: string;

  @ApiProperty({ example: 1 })
  minSelections: number;

  @ApiProperty({ example: 1 })
  maxSelections: number;

  @ApiProperty({ example: true })
  isRequired: boolean;

  @ApiProperty({ type: [ModifierDetailDto] })
  modifiers: ModifierDetailDto[];
}

export class CartItemResponseDto {
  @ApiProperty({ example: 'cart-item-uuid' })
  id: string;

  @ApiProperty({ example: 'menu-item-uuid' })
  menuItemId: string;

  @ApiProperty({ example: 'Margherita Pizza' })
  name: string;

  @ApiProperty({ example: 'Classic Margherita with fresh basil', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'https://example.com/pizza.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 5000.0, description: 'Base price per unit' })
  price: number;

  @ApiProperty({ example: 2, description: 'Quantity selected' })
  quantity: number;

  @ApiProperty({ example: 500.0, description: 'Total modifier price adjustment per unit' })
  modifiersTotal: number;

  @ApiProperty({ example: 11000.0, description: '(base price + modifiers total) × quantity' })
  totalPrice: number;

  @ApiProperty({
    type: [Object],
    description: 'Selected modifiers grouped by modifier group',
  })
  selectedModifiers: CartItemModifierGroupDto[];

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class CartTotalsDto {
  @ApiProperty({ example: 11000.0, description: 'Sum of all item totals' })
  subtotal: number;

  @ApiProperty({ example: 200.0, description: 'Delivery fee' })
  deliveryFee: number;

  @ApiProperty({ example: 550.0, description: 'Service fee (percentage of subtotal)' })
  serviceFee: number;

  @ApiProperty({ example: 0.0, description: 'Total discount amount' })
  discount: number;

  @ApiProperty({ example: 11750.0, description: 'subtotal + deliveryFee + serviceFee - discount' })
  total: number;

  @ApiProperty({ example: 1000.0, description: 'Restaurant minimum order requirement' })
  minimumOrder: number;

  @ApiProperty({ example: true, description: 'Whether the subtotal meets the minimum order' })
  meetsMinimumOrder: boolean;
}

export class RestaurantCartInfoDto {
  @ApiProperty({ example: 'restaurant-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger Palace' })
  name: string;

  @ApiProperty({ example: 200.0 })
  deliveryFee: number;

  @ApiProperty({ example: 1000.0 })
  minimumOrder: number;

  @ApiProperty({ example: true })
  isDeliveryAvailable: boolean;
}

export class CartResponseDto {
  @ApiProperty({ example: 'cart-uuid' })
  id: string;

  @ApiProperty({
    type: RestaurantCartInfoDto,
    description: 'Restaurant this cart belongs to',
    nullable: true,
  })
  restaurant: RestaurantCartInfoDto | null;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({ type: CartTotalsDto })
  totals: CartTotalsDto;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class CartItemAddedResponseDto {
  @ApiProperty({ example: 'cart-uuid' })
  cartId: string;

  @ApiProperty({ type: CartItemResponseDto })
  item: CartItemResponseDto;

  @ApiProperty({ example: 'Item added to cart' })
  message: string;
}

export class CartItemUpdatedResponseDto {
  @ApiProperty({ example: 'cart-uuid' })
  cartId: string;

  @ApiProperty({ type: CartItemResponseDto })
  item: CartItemResponseDto;

  @ApiProperty({ example: 'Cart item updated' })
  message: string;
}

export class CartCalculateResponseDto {
  @ApiProperty({ example: 'cart-uuid' })
  cartId: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({ type: CartTotalsDto })
  totals: CartTotalsDto;
}
