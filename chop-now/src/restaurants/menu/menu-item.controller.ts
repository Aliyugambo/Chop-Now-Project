import {
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  ParseUUIDPipe,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { Public } from '@/common/decorators/public.decorator';
import { MenuItemService } from './menu-item.service';
import { UploadsService } from '@/uploads/uploads.service';
import {
  CreateMenuItemDto,
  UpdateMenuItemDto,
  MenuItemResponseDto,
  MenuItemWithModifiersResponseDto,
  PaginatedMenuItemsDto,
} from './dto';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class MenuItemController {
  constructor(
    private readonly menuItemService: MenuItemService,
    private readonly uploadsService: UploadsService,
  ) {}

  @Post(':restaurantId/categories/:categoryId/items')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @UseInterceptors(
    FileFieldsInterceptor(
      [{ name: 'image', maxCount: 1 }],
      { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } },
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create menu item',
    description:
      'Creates a new item under a category. Only the restaurant owner or an admin can create items.',
  })
  @ApiResponse({
    status: 201,
    description: 'Menu item created successfully',
    type: MenuItemResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  @ApiResponse({ status: 409, description: 'Item with this name already exists' })
  async create(
    @Req() req: any,
    @UploadedFiles() files: { image?: Express.Multer.File[] },
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: any,
  ) {
    const imageFile = files.image?.[0];

    let imageUrl: string | undefined = dto.imageUrl ?? undefined;

    if (imageFile) {
      const uploaded = await this.uploadsService.uploadImage(imageFile);
      imageUrl = uploaded.secureUrl;
    }

    const parsedDto = {
      ...dto,
      price: dto.price !== undefined ? Number(dto.price) : undefined,
      displayOrder: dto.displayOrder !== undefined ? Number(dto.displayOrder) : undefined,
      isPopular: dto.isPopular === 'true' || dto.isPopular === true,
      isAvailable: dto.isAvailable === 'true' || dto.isAvailable === true,
      status: dto.status ?? 'AVAILABLE',
      imageUrl,
    };

    return this.menuItemService.create(req.user.id, restaurantId, categoryId, parsedDto);
  }

  @Get(':restaurantId/categories/:categoryId/items')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List menu items',
    description: 'Retrieves a paginated list of items in a category, sorted by display order.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu items retrieved successfully',
    type: PaginatedMenuItemsDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  async findAll(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number
  ) {
    return this.menuItemService.findAll(restaurantId, categoryId, { page, limit });
  }

  @Get(':restaurantId/items/:itemId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get menu item by ID',
    description: 'Retrieves a single menu item with its associated modifier groups and modifiers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu item retrieved successfully',
    type: MenuItemWithModifiersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  async findOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string
  ) {
    return this.menuItemService.findOne(restaurantId, itemId);
  }

  @Patch(':restaurantId/items/:itemId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @UseInterceptors(
    FileFieldsInterceptor(
      [{ name: 'image', maxCount: 1 }],
      { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } },
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Update menu item',
    description: 'Updates a menu item. Only the restaurant owner or an admin can update items.',
  })
  @ApiResponse({
    status: 200,
    description: 'Menu item updated successfully',
    type: MenuItemResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  @ApiResponse({ status: 409, description: 'Item with this name already exists' })
  async update(
    @Req() req: any,
    @UploadedFiles() files: { image?: Express.Multer.File[] },
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: any,
  ) {
    const imageFile = files.image?.[0];

    let imageUrl: string | undefined = dto.imageUrl ?? undefined;

    if (imageFile) {
      const uploaded = await this.uploadsService.uploadImage(imageFile);
      imageUrl = uploaded.secureUrl;
    }

    const parsedDto = {
      ...dto,
      price: dto.price !== undefined ? Number(dto.price) : undefined,
      displayOrder: dto.displayOrder !== undefined ? Number(dto.displayOrder) : undefined,
      isPopular: dto.isPopular === 'true' || dto.isPopular === true,
      isAvailable: dto.isAvailable === 'true' || dto.isAvailable === true,
      status: dto.status ?? 'AVAILABLE',
      imageUrl,
    };

    return this.menuItemService.update(req.user.id, restaurantId, itemId, parsedDto);
  }

  @Delete(':restaurantId/items/:itemId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete menu item',
    description:
      'Permanently deletes a menu item. Only the restaurant owner or an admin can delete items.',
  })
  @ApiResponse({ status: 200, description: 'Menu item deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  async remove(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string
  ) {
    return this.menuItemService.remove(req.user.id, restaurantId, itemId);
  }

  @Post(':restaurantId/items/:itemId/modifier-groups/:modifierGroupId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Assign modifier group to menu item',
    description: 'Links a modifier group to a menu item so customers can select modifiers.',
  })
  @ApiResponse({ status: 201, description: 'Modifier group assigned successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Menu item or modifier group not found' })
  @ApiResponse({ status: 409, description: 'Modifier group already assigned' })
  async assignModifierGroup(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Param('modifierGroupId', ParseUUIDPipe) modifierGroupId: string
  ) {
    return this.menuItemService.assignModifierGroup(restaurantId, itemId, modifierGroupId);
  }

  @Public()
  @Get(':restaurantId/items/:itemId/price')
  @ApiOperation({
    summary: 'Calculate item price',
    description:
      'Calculates the total price of a menu item with selected modifiers. Validates selection constraints (min/max selections, required groups).',
  })
  @ApiResponse({ status: 200, description: 'Price calculated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid selections or item unavailable' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async calculatePrice(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Query('modifierGroup') modifierGroups: string[],
    @Query('modifier') modifiers: string[]
  ) {
    const selections: { modifierGroupId: string; modifierIds: string[] }[] = [];
    const modifierMap: Record<string, string[]> = {};

    if (modifierGroups && modifiers) {
      if (Array.isArray(modifierGroups) && Array.isArray(modifiers)) {
        modifierGroups.forEach((gid, i) => {
          if (!modifierMap[gid]) modifierMap[gid] = [];
          modifierMap[gid].push(modifiers[i]);
        });
      }
    }

    for (const [groupId, modifierIds] of Object.entries(modifierMap)) {
      selections.push({ modifierGroupId: groupId, modifierIds });
    }

    return this.menuItemService.calculatePrice(restaurantId, itemId, selections);
  }
}
