import { Controller, Get, Put, Body, Param, UseGuards, Req, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { OperatingHoursService } from './operating-hours.service';
import {
  UpdateOperatingHoursDto,
  RestaurantHoursResponseDto,
  OperatingHoursResponseDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants/:id/hours')
export class OperatingHoursController {
  constructor(private readonly operatingHoursService: OperatingHoursService) {}

  @Get()
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get restaurant operating hours',
    description:
      'Retrieves the operating hours for a restaurant. Restaurant owners see only their own restaurants; admins can view any.',
  })
  @ApiResponse({
    status: 200,
    description: 'Operating hours retrieved successfully',
    type: RestaurantHoursResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getHours(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.operatingHoursService.getOperatingHours(req.user.id, id);
  }

  @Put()
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update restaurant operating hours',
    description:
      'Updates operating hours for a restaurant. All 7 days must be provided. Validates time format and prevents invalid time ranges.',
  })
  @ApiResponse({
    status: 200,
    description: 'Operating hours updated successfully',
    type: RestaurantHoursResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input or missing days' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async updateHours(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOperatingHoursDto
  ) {
    return this.operatingHoursService.updateOperatingHours(req.user.id, id, dto);
  }
}
