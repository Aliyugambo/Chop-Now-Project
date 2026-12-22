import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { UpdateUserProfileDto, UploadAvatarDto } from './dto';

@Injectable()
export class UserProfileService {
  private readonly logger = new Logger(UserProfileService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        profileImage: true,
        address: true,
        geoLocation: true,
        pushToken: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      success: true,
      message: 'Profile retrieved successfully',
      data: user,
    };
  }

  async updateProfile(userId: string, dto: UpdateUserProfileDto) {
    const existingUser = await this.prismaService.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    const updateData: Record<string, any> = {};

    if (dto.firstName !== undefined) {
      updateData.firstName = dto.firstName;
    }

    if (dto.lastName !== undefined) {
      updateData.lastName = dto.lastName;
    }

    if (dto.profileImage !== undefined) {
      updateData.profileImage = dto.profileImage;
    }

    if (dto.email !== undefined && dto.email !== existingUser.email) {
      const emailExists = await this.prismaService.user.findUnique({
        where: { email: dto.email },
      });

      if (emailExists) {
        throw new ConflictException('Email already in use');
      }

      updateData.email = dto.email;
    }

    if (dto.phone !== undefined && dto.phone !== existingUser.phone) {
      const phoneExists = await this.prismaService.user.findUnique({
        where: { phone: dto.phone },
      });

      if (phoneExists) {
        throw new ConflictException('Phone number already in use');
      }

      updateData.phone = dto.phone;
    }

    const updatedUser = await this.prismaService.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        profileImage: true,
        address: true,
        geoLocation: true,
        pushToken: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    };
  }

  async uploadAvatar(userId: string, dto: UploadAvatarDto) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!dto.image || typeof dto.image !== 'string') {
      throw new BadRequestException('Invalid image data');
    }

    const avatarUrl = this.processAvatarUpload(dto.image);

    const updatedUser = await this.prismaService.user.update({
      where: { id: userId },
      data: { profileImage: avatarUrl },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        profileImage: true,
        address: true,
        geoLocation: true,
        pushToken: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      success: true,
      message: 'Avatar uploaded successfully',
      data: updatedUser,
    };
  }

  async deleteAccount(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prismaService.session.deleteMany({
      where: { userId },
    });

    await this.prismaService.user.delete({
      where: { id: userId },
    });

    return {
      success: true,
      message: 'Account deleted successfully',
    };
  }

  private processAvatarUpload(imageData: string): string {
    if (imageData.startsWith('http://') || imageData.startsWith('https://')) {
      return imageData;
    }

    const base64Regex = /^data:image\/(png|jpe?g|webp|gif);base64,[a-zA-Z0-9+/]*={0,2}$/;
    if (!base64Regex.test(imageData)) {
      throw new BadRequestException('Invalid image format. Must be a valid base64 image data URI.');
    }

    return imageData;
  }
}
