import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsOptional,
  IsEnum,
  Matches,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum DayOfWeek {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}

export class DayHoursDto {
  @ApiProperty({ enum: DayOfWeek, description: 'Day of the week' })
  @IsEnum(DayOfWeek)
  dayOfWeek: DayOfWeek;

  @ApiProperty({
    example: '09:00',
    description: 'Opening time in HH:mm format (24h format)',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid time format. Use HH:mm (24h format)',
  })
  openTime?: string;

  @ApiProperty({
    example: '22:00',
    description: 'Closing time in HH:mm format (24h format)',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'Invalid time format. Use HH:mm (24h format)',
  })
  closeTime?: string;

  @ApiProperty({
    example: false,
    description: 'Whether the restaurant is closed on this day',
  })
  @IsBoolean()
  isClosed: boolean;
}

export class UpdateOperatingHoursDto {
  @ApiProperty({
    type: [DayHoursDto],
    description: 'Operating hours for each day of the week. Must provide all 7 days.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DayHoursDto)
  days: DayHoursDto[];
}

export class OperatingHoursResponseDto {
  @ApiProperty({ enum: DayOfWeek, example: 'MONDAY' })
  dayOfWeek: DayOfWeek;

  @ApiProperty({ example: '09:00', nullable: true })
  openTime: string | null;

  @ApiProperty({ example: '22:00', nullable: true })
  closeTime: string | null;

  @ApiProperty({ example: false })
  isClosed: boolean;
}

export class RestaurantHoursResponseDto {
  @ApiProperty({ type: [OperatingHoursResponseDto] })
  hours: OperatingHoursResponseDto[];
}
