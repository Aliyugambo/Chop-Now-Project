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
import { ModifierGroupService } from './modifier-group.service';
import {
  CreateModifierGroupDto,
  UpdateModifierGroupDto,
  ModifierGroupResponseDto,
  PaginatedModifierGroupsDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class ModifierGroupController {
  constructor(private readonly modifierGroupService: ModifierGroupService) {}

  @Post(':restaurantId/modifier-groups')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Create modifier group',
    description:
      'Creates a new modifier group for a restaurant. Only the restaurant owner or an admin can create modifier groups.',
  })
  @ApiResponse({
    status: 201,
    description: 'Modifier group created successfully',
    type: ModifierGroupResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  @ApiResponse({ status: 409, description: 'Modifier group with this name already exists' })
  async create(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body() dto: CreateModifierGroupDto
  ) {
    return this.modifierGroupService.create(req.user.id, restaurantId, dto);
  }

  @Get(':restaurantId/modifier-groups')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List modifier groups',
    description:
      'Retrieves a paginated list of modifier groups for a restaurant, sorted by display order. Each group includes its modifiers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifier groups retrieved successfully',
    type: PaginatedModifierGroupsDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async findAll(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    return this.modifierGroupService.findAll(restaurantId, { page, limit });
  }

  @Get(':restaurantId/modifier-groups/:groupId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get modifier group by ID',
    description: 'Retrieves a single modifier group with its modifiers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifier group retrieved successfully',
    type: ModifierGroupResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier group not found' })
  async findOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string
  ) {
    return this.modifierGroupService.findOne(restaurantId, groupId);
  }

  @Patch(':restaurantId/modifier-groups/:groupId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update modifier group',
    description:
      'Updates a modifier group. Only the restaurant owner or an admin can update modifier groups.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifier group updated successfully',
    type: ModifierGroupResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier group not found' })
  @ApiResponse({ status: 409, description: 'Modifier group with this name already exists' })
  async update(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: UpdateModifierGroupDto
  ) {
    return this.modifierGroupService.update(req.user.id, restaurantId, groupId, dto);
  }

  @Delete(':restaurantId/modifier-groups/:groupId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete modifier group',
    description:
      'Permanently deletes a modifier group. Only the restaurant owner or an admin can delete modifier groups.',
  })
  @ApiResponse({ status: 200, description: 'Modifier group deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier group not found' })
  async remove(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string
  ) {
    return this.modifierGroupService.remove(req.user.id, restaurantId, groupId);
  }
}
