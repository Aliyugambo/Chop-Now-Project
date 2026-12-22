import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsNumber,
  Min,
  Max,
  IsBoolean,
  IsEnum,
  IsArray,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RestaurantListQueryDto {
  @ApiProperty({ example: 1, description: 'Page number', required: false, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiProperty({
    example: 20,
    description: 'Number of items per page',
    required: false,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({ example: 'pizza', description: 'Search by restaurant name', required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 'Lagos', description: 'Filter by city', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ example: 'Lagos', description: 'Filter by state', required: false })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({
    example: ['italian', 'pizza'],
    description: 'Filter by cuisine (category slugs)',
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cuisine?: string[];

  @ApiProperty({ example: 4.0, description: 'Minimum rating', required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  rating?: number;

  @ApiProperty({
    example: true,
    description: 'Filter by currently open restaurants',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  openNow?: boolean;

  @ApiProperty({ example: true, description: 'Filter by delivery availability', required: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  delivery?: boolean;

  @ApiProperty({ example: true, description: 'Filter by pickup availability', required: false })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  pickup?: boolean;

  @ApiProperty({
    example: 'rating',
    description: 'Sort by field (rating, distance, name)',
    required: false,
    default: 'rating',
  })
  @IsOptional()
  @IsString()
  sort?: string;
}

export class RestaurantResponseDto {
  @ApiProperty({ example: 'rest-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger Palace' })
  name: string;

  @ApiProperty({ example: 'burger-palace-lagos' })
  slug: string;

  @ApiProperty({ example: 'https://example.com/logo.png', nullable: true })
  logo: string | null;

  @ApiProperty({ example: 'https://example.com/cover.jpg', nullable: true })
  coverImage: string | null;

  @ApiProperty({ example: 'Best burgers in Lagos', nullable: true })
  description: string | null;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({ example: 128 })
  ratingCount: number;

  @ApiProperty({ example: 200.0 })
  deliveryFee: number;

  @ApiProperty({ example: 1000.0 })
  minimumOrder: number;

  @ApiProperty({ example: true })
  isOpen: boolean;

  @ApiProperty({ example: true })
  isDeliveryAvailable: boolean;

  @ApiProperty({ example: true })
  isPickupAvailable: boolean;

  @ApiProperty({ example: 25, description: 'Estimated preparation time in minutes' })
  preparationTime: number;

  @ApiProperty({ example: ['italian', 'pizza'], description: 'Cuisine categories' })
  categories: string[];
}

export class RestaurantDetailResponseDto extends RestaurantResponseDto {
  @ApiProperty({ example: '123 Main Street' })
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

export class MenuItemResponseDto {
  @ApiProperty({ example: 'menu-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger', nullable: true })
  categoryName: string | null;

  @ApiProperty({ example: 'Margherita Pizza' })
  name: string;

  @ApiProperty({ example: 'Classic Margherita with fresh basil', nullable: true })
  description: string | null;

  @ApiProperty({ example: 5000.0 })
  price: number;

  @ApiProperty({ example: 'https://example.com/image.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: true, description: 'Whether the item is currently available' })
  status: string;
}

export class CategoryResponseDto {
  @ApiProperty({ example: 'cat-uuid' })
  id: string;

  @ApiProperty({ example: 'Italian' })
  name: string;

  @ApiProperty({ example: 'italian' })
  slug: string;
}

export class PaginatedRestaurantsDto {
  @ApiProperty({ type: [RestaurantResponseDto] })
  data: RestaurantResponseDto[];

  @ApiProperty({
    example: {
      page: 1,
      limit: 20,
      total: 100,
      totalPages: 5,
    },
  })
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
