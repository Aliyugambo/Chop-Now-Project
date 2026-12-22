import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { Public } from '@/common/decorators/public.decorator';
import { MenuCategoryService } from './menu-category.service';
import { CreateMenuCategoryDto, UpdateMenuCategoryDto, MenuCategoryResponseDto } from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class MenuCategoryController {
  constructor(private readonly menuCategoryService: MenuCategoryService) {}

  @Post(':restaurantId/menus/:menuId/categories')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Create menu category',
    description:
      'Creates a new category under a menu. Only the restaurant owner or an admin can create categories.',
  })
  @ApiResponse({
    status: 201,
    description: 'Menu category created successfully',
    type: MenuCategoryResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu or restaurant not found' })
  @ApiResponse({ status: 409, description: 'Category with this name already exists' })
  async create(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Body() dto: CreateMenuCategoryDto
  ) {
    return this.menuCategoryService.create(req.user.id, menuId, dto);
  }

  @Get(':restaurantId/menus/:menuId/categories')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List menu categories',
    description:
      'Retrieves all categories for a menu, sorted by display order. Only available categories are returned.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu categories retrieved successfully',
    type: [MenuCategoryResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu or restaurant not found' })
  async findAll(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('menuId', ParseUUIDPipe) menuId: string
  ) {
    return this.menuCategoryService.findAll(restaurantId, menuId);
  }

  @Get(':restaurantId/categories/:categoryId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get menu category by ID',
    description: 'Retrieves a single menu category with its details.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu category retrieved successfully',
    type: MenuCategoryResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu category not found' })
  async findOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string
  ) {
    return this.menuCategoryService.findOne(restaurantId, categoryId);
  }

  @Patch(':restaurantId/categories/:categoryId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update menu category',
    description:
      'Updates a menu category. Only the restaurant owner or an admin can update categories.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu category updated successfully',
    type: MenuCategoryResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu category not found' })
  @ApiResponse({ status: 409, description: 'Category with this name already exists' })
  async update(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: UpdateMenuCategoryDto
  ) {
    return this.menuCategoryService.update(req.user.id, restaurantId, categoryId, dto);
  }

  @Delete(':restaurantId/categories/:categoryId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete menu category',
    description:
      'Permanently deletes a menu category. Only the restaurant owner or an admin can delete categories.',
  })
  @ApiResponse({ status: 200, description: 'Menu category deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu category not found' })
  async remove(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string
  ) {
    return this.menuCategoryService.remove(req.user.id, restaurantId, categoryId);
  }
}
