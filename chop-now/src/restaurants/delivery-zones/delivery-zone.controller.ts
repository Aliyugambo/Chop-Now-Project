import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ParseUUIDPipe,
  ParseFloatPipe,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { Public } from '@/common/decorators/public.decorator';
import { DeliveryZoneService } from './delivery-zone.service';
import {
  CreateDeliveryZoneDto,
  UpdateDeliveryZoneDto,
  DeliveryZoneResponseDto,
  DeliveryFeeCalculationResponseDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class DeliveryZoneController {
  constructor(private readonly deliveryZoneService: DeliveryZoneService) {}

  @Get(':id/delivery-zones')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List delivery zones',
    description:
      'Retrieves all delivery zones for a restaurant. Restaurant owners can only view their own zones. Admins can view any.',
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery zones retrieved successfully',
    type: [DeliveryZoneResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async findAll(@Param('id', ParseUUIDPipe) id: string) {
    return this.deliveryZoneService.findAll(id);
  }

  @Post(':id/delivery-zones')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Create delivery zone',
    description:
      'Creates a new delivery zone for a restaurant. Only the restaurant owner or an admin can create zones.',
  })
  @ApiResponse({
    status: 201,
    description: 'Delivery zone created successfully',
    type: DeliveryZoneResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async create(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDeliveryZoneDto
  ) {
    return this.deliveryZoneService.create(req.user.id, id, dto);
  }

  @Patch(':id/delivery-zones/:zoneId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update delivery zone',
    description:
      'Updates an existing delivery zone. Only the restaurant owner or an admin can update zones.',
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery zone updated successfully',
    type: DeliveryZoneResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Delivery zone or restaurant not found' })
  @ApiResponse({ status: 400, description: 'No valid fields to update' })
  async update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string,
    @Body() dto: UpdateDeliveryZoneDto
  ) {
    return this.deliveryZoneService.update(req.user.id, id, zoneId, dto);
  }

  @Delete(':id/delivery-zones/:zoneId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete delivery zone',
    description:
      'Permanently deletes a delivery zone. Only the restaurant owner or an admin can delete zones.',
  })
  @ApiResponse({ status: 200, description: 'Delivery zone deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Delivery zone or restaurant not found' })
  async remove(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('zoneId', ParseUUIDPipe) zoneId: string
  ) {
    return this.deliveryZoneService.remove(req.user.id, id, zoneId);
  }

  @Public()
  @Get(':id/delivery-zones/check')
  @ApiOperation({
    summary: 'Check delivery fee',
    description:
      'Calculates the delivery fee for a customer location. Determines if the location falls within an active delivery zone using the Haversine formula to compute distance from the zone center.',
  })
  @ApiResponse({
    status: 200,
    description: 'Delivery fee calculated successfully',
    type: DeliveryFeeCalculationResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Delivery not available to this location or restaurant',
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async calculateFee(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('latitude', ParseFloatPipe) latitude: number,
    @Query('longitude', ParseFloatPipe) longitude: number
  ) {
    return this.deliveryZoneService.calculateDeliveryFee(id, latitude, longitude);
  }
}
