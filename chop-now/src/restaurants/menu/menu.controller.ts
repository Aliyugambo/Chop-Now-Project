import {
  Controller,
  DefaultValuePipe,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  ParseUUIDPipe,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { Public } from '@/common/decorators/public.decorator';
import { MenuService } from './menu.service';
import {
  CreateMenuDto,
  UpdateMenuDto,
  MenuResponseDto,
  MenuDetailResponseDto,
  PaginatedMenusDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post(':restaurantId/menus')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Create a menu',
    description:
      'Creates a new menu for a restaurant. Only the restaurant owner or an admin can create menus.',
  })
  @ApiResponse({ status: 201, description: 'Menu created successfully', type: MenuResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  @ApiResponse({ status: 409, description: 'Menu with this name already exists' })
  async create(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body() dto: CreateMenuDto
  ) {
    return this.menuService.create(req.user.id, restaurantId, dto);
  }

  @Get(':restaurantId/menus/manage')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List menus for restaurant management',
    description:
      'Retrieves a paginated list of menus for a restaurant. Sorted by display order. Only ACTIVE and INACTIVE menus are shown (HIDDEN excluded).',
  })
  @ApiResponse({
    status: 200,
    description: 'Menus retrieved successfully',
    type: PaginatedMenusDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async findAll(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number
  ) {
    return this.menuService.findAll(req.user.id, restaurantId, { page, limit });
  }

  @Get(':restaurantId/menus/:menuId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get menu by ID',
    description:
      'Retrieves a single menu with its categories and items. HIDDEN menus are excluded.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu retrieved successfully',
    type: MenuDetailResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu not found' })
  async findOne(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('menuId', ParseUUIDPipe) menuId: string
  ) {
    return this.menuService.findOne(req.user.id, restaurantId, menuId);
  }

  @Patch(':restaurantId/menus/:menuId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update menu',
    description: 'Updates a menu. Only the restaurant owner or an admin can update menus.',
  })
  @ApiResponse({ status: 200, description: 'Menu updated successfully', type: MenuResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu not found' })
  @ApiResponse({ status: 409, description: 'Menu with this name already exists' })
  async update(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Body() dto: UpdateMenuDto
  ) {
    return this.menuService.update(req.user.id, restaurantId, menuId, dto);
  }

  @Delete(':restaurantId/menus/:menuId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete menu',
    description:
      'Permanently deletes a menu. Only the restaurant owner or an admin can delete menus.',
  })
  @ApiResponse({ status: 200, description: 'Menu deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu not found' })
  async remove(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('menuId', ParseUUIDPipe) menuId: string
  ) {
    return this.menuService.remove(req.user.id, restaurantId, menuId);
  }
}
