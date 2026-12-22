import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  MaxLength,
  IsOptional,
  IsBoolean,
  IsLatitude,
  IsLongitude,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({ example: 'John Doe', description: 'Recipient full name' })
  @IsString()
  @MaxLength(100)
  recipientName: string;

  @ApiProperty({ example: '+2348012345678', description: 'Recipient phone number' })
  @IsString()
  @MaxLength(20)
  recipientPhone: string;

  @ApiProperty({ example: '123 Main Street, Lekki Phase 1', description: 'Full address line' })
  @IsString()
  @MaxLength(500)
  addressLine: string;

  @ApiProperty({ example: 'Lagos', description: 'City name' })
  @IsString()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Lagos', description: 'State name' })
  @IsString()
  @MaxLength(100)
  state: string;

  @ApiProperty({ example: 6.5244, description: 'Latitude coordinate', required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ example: 3.3792, description: 'Longitude coordinate', required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiProperty({
    example: 'Home',
    description: 'Address label (e.g., Home, Work)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;

  @ApiProperty({ example: false, description: 'Set as default address', required: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto {
  @ApiProperty({ example: 'John Doe', description: 'Recipient full name', required: false })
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

  @ApiProperty({ example: 'Lagos', description: 'City name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiProperty({ example: 'Lagos', description: 'State name', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @ApiProperty({ example: 6.5244, description: 'Latitude coordinate', required: false })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiProperty({ example: 3.3792, description: 'Longitude coordinate', required: false })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiProperty({
    example: 'Home',
    description: 'Address label (e.g., Home, Work)',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  label?: string;
}

export class AddressResponseDto {
  @ApiProperty({ example: 'addr-uuid' })
  id: string;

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

  @ApiProperty({ example: 6.5244, nullable: true })
  latitude: number | null;

  @ApiProperty({ example: 3.3792, nullable: true })
  longitude: number | null;

  @ApiProperty({ example: 'Home', nullable: true })
  label: string | null;

  @ApiProperty({ example: true })
  isDefault: boolean;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}
