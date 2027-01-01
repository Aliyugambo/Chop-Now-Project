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
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';
import { RestaurantManagementService } from './restaurant-management.service';
import { UploadsService } from '@/uploads/uploads.service';
import {
  CreateRestaurantDto,
  UpdateRestaurantDto,
  AdminUpdateRestaurantDto,
  RestaurantResponseDto,
} from './dto';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

@ApiTags('Restaurants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class RestaurantManagementController {
  constructor(
    private readonly restaurantManagementService: RestaurantManagementService,
    private readonly uploadsService: UploadsService,
  ) {}

  @Post()
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'logo', maxCount: 1 },
        { name: 'coverImage', maxCount: 1 },
      ],
      { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } },
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create a new restaurant with optional logo and banner image uploads',
    description:
      'Creates a new restaurant. Upload logo and coverImage as files in multipart/form-data. The restaurant will be created with PENDING status and require admin approval before becoming visible to customers.',
  })
  @ApiResponse({
    status: 201,
    description: 'Restaurant created successfully',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Insufficient role' })
  @ApiResponse({ status: 409, description: 'Restaurant with this slug already exists' })
  @ApiResponse({ status: 413, description: 'File too large (max 5 MB)' })
  async create(
    @Req() req: any,
    @UploadedFiles() files: { logo?: Express.Multer.File[]; coverImage?: Express.Multer.File[] },
    @Body() dto: any,
  ) {
    const logoFile = files.logo?.[0];
    const coverImageFile = files.coverImage?.[0];

    let logoUrl: string | undefined = dto.logo ?? undefined;
    let coverImageUrl: string | undefined = dto.coverImage ?? undefined;

    if (logoFile) {
      const uploaded = await this.uploadsService.uploadImage(logoFile);
      logoUrl = uploaded.secureUrl;
    }
    if (coverImageFile) {
      const uploaded = await this.uploadsService.uploadImage(coverImageFile);
      coverImageUrl = uploaded.secureUrl;
    }

    const parsedDto = {
      ...dto,
      deliveryFee: dto.deliveryFee !== undefined ? Number(dto.deliveryFee) : undefined,
      minimumOrder: dto.minimumOrder !== undefined ? Number(dto.minimumOrder) : undefined,
      preparationTime: dto.preparationTime !== undefined ? Number(dto.preparationTime) : undefined,
      isDeliveryAvailable: dto.isDeliveryAvailable === 'true' || dto.isDeliveryAvailable === true,
      isPickupAvailable: dto.isPickupAvailable === 'true' || dto.isPickupAvailable === true,
      logo: logoUrl,
      coverImage: coverImageUrl,
    };

    return this.restaurantManagementService.create(req.user.id, parsedDto);
  }

  @Get('manage/mine')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'List restaurants managed by the current user',
    description:
      'Restaurant owners receive their own restaurants, including pending restaurants. Admins receive all restaurants.',
  })
  @ApiResponse({ status: 200, description: 'Managed restaurants retrieved successfully' })
  async findMine(@Req() req: any) {
    return this.restaurantManagementService.findMine(req.user.id);
  }

  @Get(':id')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Get restaurant by ID',
    description:
      'Retrieves a single restaurant with full details including status history. Restaurant owners can only access their own restaurants. Admins can access any.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant retrieved successfully',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async findOne(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantManagementService.findOne(req.user.id, id);
  }

  @Patch(':id')
  @Roles(
    UserRole.RESTAURANT_OWNER,
    UserRole.RESTAURANT_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN
  )
  @ApiOperation({
    summary: 'Update restaurant',
    description:
      'Updates a restaurant profile. Restaurant owners can only update their own restaurants. Managers and Admins can update any. Status changes require admin privileges.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant updated successfully',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  @ApiResponse({ status: 409, description: 'Slug already in use or no fields to update' })
  async update(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRestaurantDto
  ) {
    return this.restaurantManagementService.update(req.user.id, id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Update restaurant status (admin only)',
    description:
      'Changes restaurant status (approve, suspend, reject, reactivate). Creates an audit log entry with the reason for the status change.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant status updated successfully',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Admin access required' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async updateStatus(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateRestaurantDto
  ) {
    return this.restaurantManagementService.updateStatus(req.user.id, id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Delete restaurant',
    description:
      'Permanently deletes a restaurant. Only the owner or an admin can delete a restaurant.',
  })
  @ApiResponse({ status: 200, description: 'Restaurant deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async remove(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.restaurantManagementService.remove(req.user.id, id);
  }

  @Post(':restaurantId/staff')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Assign a manager or staff to a restaurant',
    description:
      'Assigns a user with RESTAURANT_MANAGER or RESTAURANT_STAFF role as staff to the restaurant. Only the restaurant owner or admin can assign staff.',
  })
  @ApiResponse({ status: 201, description: 'Staff assigned successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant or user not found' })
  @ApiResponse({ status: 409, description: 'User already assigned to this restaurant' })
  async assignStaff(
    @Req() req: any,
    @Param('restaurantId', ParseUUIDPipe) restaurantId: string,
    @Body() body: { userId: string; role?: string },
  ) {
    return this.restaurantManagementService.assignStaff(req.user.id, restaurantId, body.userId, body.role ?? 'RESTAURANT_MANAGER');
  }

  @Get(':restaurantId/staff')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.RESTAURANT_MANAGER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'List staff assigned to a restaurant',
    description:
      'Retrieves all staff members assigned to a restaurant. Owner, managers, and admins can view.',
  })
  @ApiResponse({ status: 200, description: 'Staff list retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async listStaff(@Req() req: any, @Param('restaurantId', ParseUUIDPipe) restaurantId: string) {
    return this.restaurantManagementService.listStaff(req.user.id, restaurantId);
  }

  @Delete('staff/:staffId')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Remove staff from a restaurant',
    description:
      'Removes a staff member from a restaurant. Only the restaurant owner or admin can remove staff.',
  })
  @ApiResponse({ status: 200, description: 'Staff removed successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Staff assignment not found' })
  async removeStaff(
    @Req() req: any,
    @Param('staffId', ParseUUIDPipe) staffId: string,
  ) {
    return this.restaurantManagementService.removeStaff(req.user.id, staffId);
  }
}
