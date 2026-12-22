import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min, Max, IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDeliveryZoneDto {
  @ApiProperty({ example: 6.4541, description: 'Center latitude of the delivery zone' })
  @IsNumber()
  @Min(-90)
  @Max(90)
  centerLatitude: number;

  @ApiProperty({ example: 3.4763, description: 'Center longitude of the delivery zone' })
  @IsNumber()
  @Min(-180)
  @Max(180)
  centerLongitude: number;

  @ApiProperty({ example: 10, description: 'Delivery radius in kilometers', minimum: 0.1 })
  @IsNumber()
  @Min(0.1)
  @Max(1000)
  radiusKm: number;

  @ApiProperty({ example: 200.0, description: 'Delivery fee for this zone', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiProperty({ example: 1000.0, description: 'Minimum order amount for this zone', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the zone is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDeliveryZoneDto {
  @ApiProperty({
    example: 6.4541,
    description: 'Center latitude of the delivery zone',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  centerLatitude?: number;

  @ApiProperty({
    example: 3.4763,
    description: 'Center longitude of the delivery zone',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  centerLongitude?: number;

  @ApiProperty({ example: 10, description: 'Delivery radius in kilometers', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(1000)
  radiusKm?: number;

  @ApiProperty({ example: 200.0, description: 'Delivery fee for this zone', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryFee?: number;

  @ApiProperty({
    example: 1000.0,
    description: 'Minimum order amount for this zone',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumOrder?: number;

  @ApiProperty({ example: true, description: 'Whether the zone is active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeliveryZoneResponseDto {
  @ApiProperty({ example: 'zone-uuid' })
  id: string;

  @ApiProperty({ example: 'rest-uuid' })
  restaurantId: string;

  @ApiProperty({ example: 6.4541 })
  centerLatitude: number;

  @ApiProperty({ example: 3.4763 })
  centerLongitude: number;

  @ApiProperty({ example: 10, description: 'Radius in kilometers' })
  radiusKm: number;

  @ApiProperty({ example: 200.0 })
  deliveryFee: number;

  @ApiProperty({ example: 1000.0 })
  minimumOrder: number;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt: Date;
}

export class DeliveryFeeCalculationResponseDto {
  @ApiProperty({
    example: 200.0,
    description: 'Delivery fee for the zone covering the customer location',
  })
  deliveryFee: number;

  @ApiProperty({ example: 1000.0, description: 'Minimum order amount for the zone' })
  minimumOrder: number;

  @ApiProperty({ example: 12.5, description: 'Distance from customer to zone center in km' })
  distanceKm: number;

  @ApiProperty({ example: 'zone-uuid', description: 'ID of the matching delivery zone' })
  zoneId: string;

  @ApiProperty({ example: true, description: 'Whether the location is within delivery range' })
  isWithinZone: boolean;

  @ApiProperty({
    example: 'Delivery available',
    description: 'Message describing the delivery availability',
  })
  message: string;
}

export class DeliveryZoneNotFoundErrorDto {
  @ApiProperty({ example: 'Delivery not available to this location' })
  message: string;
}
