import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  MaxLength,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
  IsEnum,
  IsLatitude,
  IsLongitude,
} from 'class-validator';

export class CreateRestaurantDto {
  @ApiProperty({ example: 'Burger Palace', description: 'Restaurant name' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'burger-palace-lagos',
    description: 'Restaurant slug (unique URL identifier)',
  })
  @IsString()
  @MaxLength(100)
  slug: string;

  @ApiProperty({
    example: 'Best burgers in Lagos',
    description: 'Restaurant description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/logo.png',
    description: 'Logo URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiProperty({
    example: 'https://example.com/cover.jpg',
    description: 'Cover image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  coverImage?: string;

  @ApiProperty({
    example: '+2348012345678',
    description: 'Restaurant phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    example: 'info@burgerpalace.com',
    description: 'Restaurant email',
    required: false,
  })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiProperty({ example: '123 Main Street, Lekki Phase 1', description: 'Full address line' })
  @IsString()
  @MaxLength(500)
  addressLine: string;

  @ApiProperty({ example: 'Lagos', description: 'City' })
  @IsString()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Lagos', description: 'State' })
  @IsString()
  @MaxLength(100)
  state: string;

  @ApiProperty({ example: 6.4541, description: 'Latitude', required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ example: 3.4763, description: 'Longitude', required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiProperty({ example: 200.0, description: 'Base delivery fee', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiProperty({ example: 1000.0, description: 'Minimum order amount', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumOrder?: number;

  @ApiProperty({ example: 25, description: 'Preparation time in minutes', default: 30 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  preparationTime?: number;

  @ApiProperty({ example: true, description: 'Delivery availability', default: false })
  @IsOptional()
  @IsBoolean()
  isDeliveryAvailable?: boolean;

  @ApiProperty({ example: true, description: 'Pickup availability', default: false })
  @IsOptional()
  @IsBoolean()
  isPickupAvailable?: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether customers can schedule a future order',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  allowsScheduling?: boolean;
}

export class UpdateRestaurantDto {
  @ApiProperty({
    example: 'Burger Palace Updated',
    description: 'Restaurant name',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    example: 'burger-palace-lagos-v2',
    description: 'Restaurant slug',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  slug?: string;

  @ApiProperty({
    example: 'Updated description',
    description: 'Restaurant description',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'https://example.com/new-logo.png',
    description: 'Logo URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiProperty({
    example: 'https://example.com/new-cover.jpg',
    description: 'Cover image URL',
    required: false,
  })
  @IsOptional()
  @IsString()
  coverImage?: string;

  @ApiProperty({
    example: '+2348099999999',
    description: 'Restaurant phone number',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    example: 'new@burgerpalace.com',
    description: 'Restaurant email',
    required: false,
  })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiProperty({ example: '456 Updated Street', description: 'Full address line', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  addressLine?: string;

  @ApiProperty({ example: 'Abuja', description: 'City', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiProperty({ example: 'Abuja', description: 'State', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({ example: 9.0579, description: 'Latitude', required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ example: 7.4951, description: 'Longitude', required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiProperty({ example: 300.0, description: 'Base delivery fee', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiProperty({ example: 1500.0, description: 'Minimum order amount', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumOrder?: number;

  @ApiProperty({ example: 40, description: 'Preparation time in minutes', required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  preparationTime?: number;

  @ApiProperty({ example: true, description: 'Delivery availability', required: false })
  @IsOptional()
  @IsBoolean()
  isDeliveryAvailable?: boolean;

  @ApiProperty({ example: true, description: 'Pickup availability', required: false })
  @IsOptional()
  @IsBoolean()
  isPickupAvailable?: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether customers can schedule a future order',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  allowsScheduling?: boolean;

  @ApiProperty({ example: true, description: 'Open/closed status', required: false })
  @IsOptional()
  @IsBoolean()
  isOpen?: boolean;
}

export class AdminUpdateRestaurantDto {
  @ApiProperty({
    enum: ['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED'],
    description: 'Restaurant status',
    required: false,
  })
  @IsOptional()
  @IsEnum(['PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED'])
  status?: string;

  @ApiProperty({
    example: 'Violation of terms',
    description: 'Reason for status change (admin only)',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class RestaurantResponseDto {
  @ApiProperty({ example: 'rest-uuid' })
  id: string;

  @ApiProperty({ example: 'Burger Palace' })
  name: string;

  @ApiProperty({ example: 'burger-palace-lagos' })
  slug: string;

  @ApiProperty({ example: 'Best burgers in Lagos', nullable: true })
  description: string | null;

  @ApiProperty({ example: 'https://example.com/logo.png', nullable: true })
  logo: string | null;

  @ApiProperty({ example: 'https://example.com/cover.jpg', nullable: true })
  coverImage: string | null;

  @ApiProperty({ example: '+2348012345678', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 'info@burgerpalace.com', nullable: true })
  email: string | null;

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

  @ApiProperty({ example: 200.0 })
  deliveryFee: number;

  @ApiProperty({ example: 1000.0 })
  minimumOrder: number;

  @ApiProperty({ example: 25 })
  preparationTime: number;

  @ApiProperty({ example: true })
  isDeliveryAvailable: boolean;

  @ApiProperty({ example: true })
  isPickupAvailable: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether customers can schedule a future order',
  })
  allowsScheduling: boolean;

  @ApiProperty({ example: true })
  isOpen: boolean;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ example: 'owner-uuid' })
  ownerId: string;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({ example: 128 })
  ratingCount: number;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}
