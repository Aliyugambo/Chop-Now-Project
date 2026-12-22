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
import { ModifierService } from './modifier.service';
import {
  CreateModifierDto,
  UpdateModifierDto,
  ModifierResponseDto,
  PaginatedModifiersDto,
} from './dto';

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class ModifierController {
  constructor(private readonly modifierService: ModifierService) {}

  @Post(':restaurantId/modifier-groups/:groupId/modifiers')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Create modifier',
    description:
      'Creates a new modifier within a modifier group. Only the restaurant owner or an admin can create modifiers.',
  })
  @ApiResponse({
    status: 201,
    description: 'Modifier created successfully',
    type: ModifierResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier group not found' })
  @ApiResponse({ status: 409, description: 'Modifier with this name already exists in this group' })
  async create(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: CreateModifierDto
  ) {
    return this.modifierService.create(req.user.id, restaurantId, groupId, dto);
  }

  @Get(':restaurantId/modifier-groups/:groupId/modifiers')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'List modifiers',
    description:
      'Retrieves a paginated list of modifiers within a modifier group, sorted by display order.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifiers retrieved successfully',
    type: PaginatedModifiersDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier group not found' })
  async findAll(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ) {
    return this.modifierService.findAll(restaurantId, groupId, { page, limit });
  }

  @Get(':restaurantId/modifiers/:modifierId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get modifier by ID',
    description: 'Retrieves a single modifier.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifier retrieved successfully',
    type: ModifierResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier not found' })
  async findOne(
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('modifierId', ParseUUIDPipe) modifierId: string
  ) {
    return this.modifierService.findOne(restaurantId, modifierId);
  }

  @Patch(':restaurantId/modifier-groups/:groupId/modifiers/:modifierId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update modifier',
    description: 'Updates a modifier. Only the restaurant owner or an admin can update modifiers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Modifier updated successfully',
    type: ModifierResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier not found' })
  @ApiResponse({ status: 409, description: 'Modifier with this name already exists in this group' })
  async update(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('modifierId', ParseUUIDPipe) modifierId: string,
    @Body() dto: UpdateModifierDto
  ) {
    return this.modifierService.update(req.user.id, restaurantId, modifierId, dto);
  }

  @Delete(':restaurantId/modifier-groups/:groupId/modifiers/:modifierId')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Delete modifier',
    description:
      'Permanently deletes a modifier. Only the restaurant owner or an admin can delete modifiers.',
  })
  @ApiResponse({ status: 200, description: 'Modifier deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 404, description: 'Modifier not found' })
  async remove(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('modifierId', ParseUUIDPipe) modifierId: string
  ) {
    return this.modifierService.remove(req.user.id, restaurantId, modifierId);
  }
}
