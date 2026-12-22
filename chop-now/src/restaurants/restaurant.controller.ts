import { Controller, Get, Param, Query, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { RestaurantService } from './restaurant.service';
import {
  RestaurantListQueryDto,
  RestaurantResponseDto,
  RestaurantDetailResponseDto,
  MenuItemResponseDto,
  CategoryResponseDto,
  PaginatedRestaurantsDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List restaurants',
    description:
      'Retrieves a paginated list of restaurants with optional filtering and sorting. Supports search by name, city, state, cuisine, rating, availability, delivery, and pickup options.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurants retrieved successfully',
    type: PaginatedRestaurantsDto,
  })
  async list(@Query() query: RestaurantListQueryDto) {
    return this.restaurantService.findMany(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({
    summary: 'Get restaurant details',
    description:
      'Retrieves detailed information about a single restaurant including address and categories.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant retrieved successfully',
    type: RestaurantDetailResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getRestaurant(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantService.findOne(id);
  }

  @Public()
  @Get(':id/menus')
  @ApiOperation({
    summary: 'Get restaurant menu items',
    description:
      'Retrieves all available menu items for a restaurant. Only items with status AVAILABLE are returned.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu items retrieved successfully',
    type: [MenuItemResponseDto],
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getMenus(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantService.getMenus(id);
  }

  @Public()
  @Get(':id/categories')
  @ApiOperation({
    summary: 'Get restaurant categories',
    description: 'Retrieves all categories associated with a restaurant.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant categories retrieved successfully',
    type: [CategoryResponseDto],
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getCategories(@Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantService.getCategories(id);
  }
}
