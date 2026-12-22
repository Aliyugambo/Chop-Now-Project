import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
  IsInt,
  IsEnum,
  IsLatitude,
  IsLongitude,
  MaxLength,
} from 'class-validator';

export class CreateMenuDto {
  @ApiProperty({ example: 'Main Menu', description: 'Menu name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'Our full menu', description: 'Menu description', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/menu.jpg',
    description: 'Menu image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 0, description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({
    example: 'ACTIVE',
    enum: ['ACTIVE', 'INACTIVE', 'HIDDEN'],
    description: 'Menu status',
    default: 'ACTIVE',
  })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'HIDDEN'])
  status?: string;

  @ApiProperty({
    example: false,
    description: 'Whether this menu is delivery-only',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDeliveryOnly?: boolean;
}

export class UpdateMenuDto {
  @ApiProperty({ example: 'Updated Menu Name', description: 'Menu name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({ example: 'Updated description', description: 'Menu description', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/new-menu.jpg',
    description: 'Menu image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 1, description: 'Display order for sorting', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({
    example: 'ACTIVE',
    enum: ['ACTIVE', 'INACTIVE', 'HIDDEN'],
    description: 'Menu status',
    required: false,
  })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'HIDDEN'])
  status?: string;

  @ApiProperty({
    example: true,
    description: 'Whether this menu is delivery-only',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isDeliveryOnly?: boolean;
}

export class MenuResponseDto {
  @ApiProperty({ example: 'menu-uuid' })
  id: string;

  @ApiProperty({ example: 'rest-uuid' })
  restaurantId: string;

  @ApiProperty({ example: 'Main Menu' })
  name: string;

  @ApiProperty({ example: 'Our full menu', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'https://example.com/menu.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ example: false })
  isDeliveryOnly: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class CreateMenuCategoryDto {
  @ApiProperty({ example: 'Appetizers', description: 'Category name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'Small plates to start',
    description: 'Category description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/appetizers.jpg',
    description: 'Category image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 0, description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class UpdateMenuCategoryDto {
  @ApiProperty({ example: 'Starters', description: 'Category name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    example: 'Updated description',
    description: 'Category description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/starters.jpg',
    description: 'Category image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: 1, description: 'Display order for sorting', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the category is available', required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class MenuCategoryResponseDto {
  @ApiProperty({ example: 'cat-uuid' })
  id: string;

  @ApiProperty({ example: 'menu-uuid' })
  menuId: string;

  @ApiProperty({ example: 'Appetizers' })
  name: string;

  @ApiProperty({ example: 'Small plates to start', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'https://example.com/appetizers.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class CreateMenuItemDto {
  @ApiProperty({ example: 'cat-uuid', description: 'Menu category ID', required: false })
  @IsOptional()
  @IsString()
  menuCategoryId?: string;

  @ApiProperty({ example: 'Margherita Pizza', description: 'Item name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'Classic Margherita with fresh basil',
    description: 'Item description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: 5000.0, description: 'Item price' })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({
    example: 'https://example.com/pizza.jpg',
    description: 'Item image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: 'AVAILABLE',
    enum: ['AVAILABLE', 'UNAVAILABLE'],
    description: 'Item status',
    default: 'AVAILABLE',
  })
  @IsOptional()
  @IsEnum(['AVAILABLE', 'UNAVAILABLE'])
  status?: string;

  @ApiProperty({ example: false, description: 'Whether the item is popular', default: false })
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;

  @ApiProperty({ example: 0, description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the item is available', default: true })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class UpdateMenuItemDto {
  @ApiProperty({ example: 'cat-uuid', description: 'Menu category ID', required: false })
  @IsOptional()
  @IsString()
  menuCategoryId?: string;

  @ApiProperty({ example: 'Updated Pizza', description: 'Item name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({ example: 'Updated description', description: 'Item description', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: 5500.0, description: 'Item price', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiProperty({
    example: 'https://example.com/updated.jpg',
    description: 'Item image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: 'AVAILABLE',
    enum: ['AVAILABLE', 'UNAVAILABLE'],
    description: 'Item status',
    required: false,
  })
  @IsOptional()
  @IsEnum(['AVAILABLE', 'UNAVAILABLE'])
  status?: string;

  @ApiProperty({ example: true, description: 'Whether the item is popular', required: false })
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;

  @ApiProperty({ example: 1, description: 'Display order for sorting', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({ example: false, description: 'Whether the item is available', required: false })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class MenuItemResponseDto {
  @ApiProperty({ example: 'item-uuid' })
  id: string;

  @ApiProperty({ example: 'menu-uuid' })
  menuId: string;

  @ApiProperty({ example: 'cat-uuid', nullable: true })
  menuCategoryId: string | null;

  @ApiProperty({ example: 'Margherita Pizza' })
  name: string;

  @ApiProperty({ example: 'Classic Margherita with fresh basil', nullable: true })
  description: string | null;

  @ApiProperty({ example: 5000.0 })
  price: number;

  @ApiProperty({ example: 'https://example.com/pizza.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 'AVAILABLE' })
  status: string;

  @ApiProperty({ example: false })
  isPopular: boolean;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class CreateModifierGroupDto {
  @ApiProperty({ example: 'Crust Size', description: 'Modifier group name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'Choose your crust',
    description: 'Modifier group description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'SINGLE',
    enum: ['SINGLE', 'MULTIPLE'],
    description: 'Selection mode',
    default: 'SINGLE',
  })
  @IsOptional()
  @IsEnum(['SINGLE', 'MULTIPLE'])
  selectionMode?: string;

  @ApiProperty({ example: 0, description: 'Minimum selections required', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  minSelections?: number;

  @ApiProperty({ example: 1, description: 'Maximum selections allowed', default: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxSelections?: number;

  @ApiProperty({
    example: false,
    description: 'Whether this modifier group is required',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiProperty({ example: 0, description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({
    example: true,
    description: 'Whether this modifier group is available',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class UpdateModifierGroupDto {
  @ApiProperty({
    example: 'Updated Crust Size',
    description: 'Modifier group name',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    example: 'Updated description',
    description: 'Modifier group description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'MULTIPLE',
    enum: ['SINGLE', 'MULTIPLE'],
    description: 'Selection mode',
    required: false,
  })
  @IsOptional()
  @IsEnum(['SINGLE', 'MULTIPLE'])
  selectionMode?: string;

  @ApiProperty({ example: 1, description: 'Minimum selections required', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  minSelections?: number;

  @ApiProperty({ example: 3, description: 'Maximum selections allowed', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxSelections?: number;

  @ApiProperty({
    example: true,
    description: 'Whether this modifier group is required',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @ApiProperty({ example: 1, description: 'Display order for sorting', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiProperty({
    example: false,
    description: 'Whether this modifier group is available',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}

export class CreateModifierDto {
  @ApiProperty({ example: 'Thin Crust', description: 'Modifier name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'Thin and crispy crust',
    description: 'Modifier description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 500.0,
    description: 'Price adjustment (added to base price)',
    default: 0,
  })
  @IsOptional()
  @IsNumber()
  priceAdjustment?: number;

  @ApiProperty({
    example: 'https://example.com/thin-crust.jpg',
    description: 'Modifier image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({ example: true, description: 'Whether this modifier is available', default: true })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ example: 0, description: 'Display order for sorting', default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class UpdateModifierDto {
  @ApiProperty({ example: 'Updated Thin Crust', description: 'Modifier name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    example: 'Updated description',
    description: 'Modifier description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 600.0,
    description: 'Price adjustment (added to base price)',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  priceAdjustment?: number;

  @ApiProperty({
    example: 'https://example.com/updated.jpg',
    description: 'Modifier image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiProperty({
    example: false,
    description: 'Whether this modifier is available',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiProperty({ example: 1, description: 'Display order for sorting', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class ModifierResponseDto {
  @ApiProperty({ example: 'mod-uuid' })
  id: string;

  @ApiProperty({ example: 'group-uuid' })
  modifierGroupId: string;

  @ApiProperty({ example: 'Thin Crust' })
  name: string;

  @ApiProperty({ example: 'Thin and crispy crust', nullable: true })
  description: string | null;

  @ApiProperty({ example: 500.0 })
  priceAdjustment: number;

  @ApiProperty({ example: 'https://example.com/thin-crust.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class ModifierGroupResponseDto {
  @ApiProperty({ example: 'group-uuid' })
  id: string;

  @ApiProperty({ example: 'rest-uuid' })
  restaurantId: string;

  @ApiProperty({ example: 'Crust Size' })
  name: string;

  @ApiProperty({ example: 'Choose your crust', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'SINGLE' })
  selectionMode: string;

  @ApiProperty({ example: 0 })
  minSelections: number;

  @ApiProperty({ example: 1 })
  maxSelections: number;

  @ApiProperty({ example: false })
  isRequired: boolean;

  @ApiProperty({ example: 0 })
  displayOrder: number;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ type: [ModifierResponseDto] })
  modifiers: ModifierResponseDto[];

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class MenuItemModifierGroupResponseDto {
  @ApiProperty({ example: 'group-uuid' })
  modifierGroupId: string;

  @ApiProperty({ example: 'Crust Size' })
  name: string;

  @ApiProperty({ example: 'SINGLE' })
  selectionMode: string;

  @ApiProperty({ example: 0 })
  minSelections: number;

  @ApiProperty({ example: 1 })
  maxSelections: number;

  @ApiProperty({ example: false })
  isRequired: boolean;

  @ApiProperty({ type: [ModifierResponseDto] })
  modifiers: ModifierResponseDto[];
}

export class MenuItemWithModifiersResponseDto extends MenuItemResponseDto {
  @ApiProperty({
    type: [MenuItemModifierGroupResponseDto],
    description: 'Modifier groups available for this item',
  })
  modifierGroups: MenuItemModifierGroupResponseDto[];
}

export class MenuDetailResponseDto extends MenuResponseDto {
  @ApiProperty({ type: [MenuCategoryResponseDto] })
  categories: MenuCategoryResponseDto[];
}

export class PaginatedMenusDto {
  @ApiProperty({ type: [MenuResponseDto] })
  data: MenuResponseDto[];

  @ApiProperty({
    example: {
      page: 1,
      limit: 20,
      total: 10,
      totalPages: 1,
    },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class PaginatedMenuItemsDto {
  @ApiProperty({ type: [MenuItemResponseDto] })
  data: MenuItemResponseDto[];

  @ApiProperty({
    example: {
      page: 1,
      limit: 20,
      total: 50,
      totalPages: 3,
    },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class PaginatedModifierGroupsDto {
  @ApiProperty({ type: [ModifierGroupResponseDto] })
  data: ModifierGroupResponseDto[];

  @ApiProperty({
    example: {
      page: 1,
      limit: 20,
      total: 5,
      totalPages: 1,
    },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class PaginatedModifiersDto {
  @ApiProperty({ type: [ModifierResponseDto] })
  data: ModifierResponseDto[];

  @ApiProperty({
    example: {
      page: 1,
      limit: 20,
      total: 10,
      totalPages: 1,
    },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
