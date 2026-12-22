import { Controller, Get, Patch, Post, Delete, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { UserProfileService } from './user-profile.service';
import { UpdateUserProfileDto, UploadAvatarDto, UserResponseDto } from './dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserProfileController {
  constructor(private readonly userProfileService: UserProfileService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get current user profile',
    description:
      "Retrieves the authenticated user's profile information including verification status, account status, and personal details.",
  })
  @ApiResponse({
    status: 200,
    description: 'Profile retrieved successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Req() req: any) {
    return this.userProfileService.getProfile(req.user.id);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update current user profile',
    description:
      "Updates the authenticated user's profile. Only firstName, lastName, email, phone, and profileImage can be modified. Roles, permissions, status, and internal fields are protected.",
  })
  @ApiResponse({ status: 200, description: 'Profile updated successfully', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 409, description: 'Email or phone already in use' })
  async updateProfile(@Req() req: any, @Body() dto: UpdateUserProfileDto) {
    return this.userProfileService.updateProfile(req.user.id, dto);
  }

  @Post('me/avatar')
  @ApiOperation({
    summary: 'Upload user avatar',
    description:
      'Uploads a new avatar image for the authenticated user. Accepts base64 encoded image data URI.',
  })
  @ApiResponse({ status: 200, description: 'Avatar uploaded successfully', type: UserResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid image data' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async uploadAvatar(@Req() req: any, @Body() dto: UploadAvatarDto) {
    return this.userProfileService.uploadAvatar(req.user.id, dto);
  }

  @Delete('me')
  @ApiOperation({
    summary: 'Delete current user account',
    description:
      "Permanently deletes the authenticated user's account and all associated sessions.",
  })
  @ApiResponse({ status: 200, description: 'Account deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteAccount(@Req() req: any) {
    return this.userProfileService.deleteAccount(req.user.id);
  }
}
