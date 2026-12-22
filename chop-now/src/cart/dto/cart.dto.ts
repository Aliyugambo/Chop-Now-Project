import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsInt,
  Min,
  Max,
  IsArray,
  IsOptional,
  ValidateNested,
  IsLatitude,
  IsLongitude,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ModifierSelectionDto {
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

export class AddCartItemDto {
  @ApiProperty({
    example: 'restaurant-uuid',
    description:
      'The restaurant this item belongs to. Cannot be changed once items are in the cart.',
  })
  @IsString()
  restaurantId: string;

  @ApiProperty({
    example: 'menu-item-uuid',
    description: 'The menu item ID to add to the cart',
  })
  @IsString()
  menuItemId: string;

  @ApiProperty({
    example: 2,
    description: 'Quantity of this item to add',
    default: 1,
    minimum: 1,
    maximum: 99,
  })
  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;

  @ApiProperty({
    type: [ModifierSelectionDto],
    description:
      'Selected modifiers for this item. Each entry maps a modifier group to selected modifier IDs.',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierSelectionDto)
  selectedModifiers?: ModifierSelectionDto[];
}

export class UpdateCartItemDto {
  @ApiProperty({
    example: 3,
    description: 'Updated quantity for this cart item',
    minimum: 1,
    maximum: 99,
    required: false,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(99)
  quantity?: number;

  @ApiProperty({
    type: [ModifierSelectionDto],
    description: 'Updated selected modifiers for this item',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierSelectionDto)
  selectedModifiers?: ModifierSelectionDto[];
}

export class CalculateCartDto {
  @ApiProperty({
    example: 6.4541,
    description: 'Latitude for delivery fee calculation',
    required: false,
  })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({
    example: 3.4763,
    description: 'Longitude for delivery fee calculation',
    required: false,
  })
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
