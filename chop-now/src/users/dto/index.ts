import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsDateString } from 'class-validator';

export class UpdateUserProfileDto {
  @ApiProperty({
    example: 'John',
    description: 'User first name',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  firstName?: string;

  @ApiProperty({
    example: 'Doe',
    description: 'User last name',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  lastName?: string;

  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'User email address',
    required: false,
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    example: '+2348012345678',
    description: 'User phone number',
    required: false,
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    example: 'https://example.com/avatar.jpg',
    description: 'Avatar URL',
    required: false,
  })
  @IsString()
  @IsOptional()
  profileImage?: string;
}

export class UploadAvatarDto {
  @ApiProperty({
    description: 'Base64 encoded avatar image',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJR...',
    required: true,
  })
  @IsString()
  image: string;
}

export class UserResponseDto {
  @ApiProperty({ example: 'user-uuid' })
  id: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  email: string;

  @ApiProperty({ example: '+2348012345678', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 'John' })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  lastName: string;

  @ApiProperty({ example: 'CUSTOMER' })
  role: string;

  @ApiProperty({ example: 'ACTIVE' })
  status: string;

  @ApiProperty({ example: true })
  isVerified: boolean;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z', nullable: true })
  emailVerifiedAt: Date | null;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z', nullable: true })
  phoneVerifiedAt: Date | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', nullable: true })
  profileImage: string | null;

  @ApiProperty({ required: false, nullable: true })
  address?: Record<string, any> | null;

  @ApiProperty({ required: false, nullable: true })
  geoLocation?: Record<string, any> | null;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', nullable: true })
  pushToken: string | null;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-10-01T00:00:00.000Z' })
  updatedAt: Date;
}
