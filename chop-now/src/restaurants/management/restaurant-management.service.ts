import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RestaurantStatus } from '@prisma/client';
import { CreateRestaurantDto, UpdateRestaurantDto, AdminUpdateRestaurantDto } from './dto';

@Injectable()
export class RestaurantManagementService {
  private readonly logger = new Logger(RestaurantManagementService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async create(userId: string, dto: CreateRestaurantDto) {
    const existingSlug = await this.prismaService.restaurant.findUnique({
      where: { slug: dto.slug },
    });

    if (existingSlug) {
      throw new ConflictException('Restaurant with this slug already exists');
    }

    const restaurant = await this.prismaService.restaurant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        logo: dto.logo,
        coverImage: dto.coverImage,
        phone: dto.phone,
        email: dto.email,
        addressLine: dto.addressLine,
        city: dto.city,
        state: dto.state,
        latitude: dto.latitude,
        longitude: dto.longitude,
        deliveryFee: dto.deliveryFee ?? 0,
        minimumOrder: dto.minimumOrder ?? 0,
        preparationTime: dto.preparationTime ?? 30,
        isDeliveryAvailable: dto.isDeliveryAvailable ?? false,
        isPickupAvailable: dto.isPickupAvailable ?? false,
        allowsScheduling: dto.allowsScheduling ?? false,
        status: RestaurantStatus.PENDING,
        ownerId: userId,
      },
    });

    this.logger.log(`Restaurant ${restaurant.name} created by user ${userId}`);

    await this.logStatusChange(restaurant.id, null, 'PENDING', userId);

    return {
      success: true,
      message: 'Restaurant created successfully. Pending approval.',
      data: this.formatRestaurant(restaurant),
    };
  }

  async findMine(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const restaurants = await this.prismaService.restaurant.findMany({
      where:
        user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
          ? { status: { not: 'DELETED' } }
          : { ownerId: userId, status: { not: 'DELETED' } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      message: 'Managed restaurants retrieved successfully',
      data: restaurants.map((restaurant) => this.formatRestaurant(restaurant)),
    };
  }

  async findOne(userId: string, id: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id },
      include: { statusHistory: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('You do not have access to this restaurant');
      }
    }

    return {
      success: true,
      message: 'Restaurant retrieved successfully',
      data: this.formatRestaurant(restaurant),
    };
  }

  async update(userId: string, id: string, dto: UpdateRestaurantDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true, slug: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('You do not have permission to update this restaurant');
      }
    }

    const updateData: Record<string, any> = {};

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.slug !== undefined) {
      if (dto.slug !== restaurant.slug) {
        const existing = await this.prismaService.restaurant.findUnique({
          where: { slug: dto.slug },
        });
        if (existing) {
          throw new ConflictException('Restaurant with this slug already exists');
        }
      }
      updateData.slug = dto.slug;
    }
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.logo !== undefined) updateData.logo = dto.logo;
    if (dto.coverImage !== undefined) updateData.coverImage = dto.coverImage;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.email !== undefined) updateData.email = dto.email;
    if (dto.addressLine !== undefined) updateData.addressLine = dto.addressLine;
    if (dto.city !== undefined) updateData.city = dto.city;
    if (dto.state !== undefined) updateData.state = dto.state;
    if (dto.latitude !== undefined) updateData.latitude = dto.latitude;
    if (dto.longitude !== undefined) updateData.longitude = dto.longitude;
    if (dto.deliveryFee !== undefined) updateData.deliveryFee = dto.deliveryFee;
    if (dto.minimumOrder !== undefined) updateData.minimumOrder = dto.minimumOrder;
    if (dto.preparationTime !== undefined) updateData.preparationTime = dto.preparationTime;
    if (dto.isDeliveryAvailable !== undefined)
      updateData.isDeliveryAvailable = dto.isDeliveryAvailable;
    if (dto.isPickupAvailable !== undefined) updateData.isPickupAvailable = dto.isPickupAvailable;
    if (dto.allowsScheduling !== undefined) updateData.allowsScheduling = dto.allowsScheduling;
    if (dto.isOpen !== undefined) updateData.isOpen = dto.isOpen;

    if (Object.keys(updateData).length === 0) {
      throw new ConflictException('No valid fields to update');
    }

    const updatedRestaurant = await this.prismaService.restaurant.update({
      where: { id },
      data: updateData,
    });

    return {
      success: true,
      message: 'Restaurant updated successfully',
      data: this.formatRestaurant(updatedRestaurant),
    };
  }

  async updateStatus(userId: string, id: string, dto: AdminUpdateRestaurantDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true, name: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only administrators can change restaurant status');
    }

    if (dto.status === restaurant.status) {
      return {
        success: true,
        message: 'Restaurant status is already ' + restaurant.status,
        data: this.formatRestaurant(restaurant),
      };
    }

    const updatedRestaurant = await this.prismaService.restaurant.update({
      where: { id },
      data: { status: dto.status as RestaurantStatus },
    });

    await this.logStatusChange(id, restaurant.status, dto.status ?? 'ACTIVE', userId, dto.reason);

    this.logger.log(
      `Restaurant status changed from ${restaurant.status} to ${dto.status} by admin ${userId}`
    );

    return {
      success: true,
      message: 'Restaurant status updated successfully',
      data: this.formatRestaurant(updatedRestaurant),
    };
  }

  async remove(userId: string, id: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true, status: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('You do not have permission to delete this restaurant');
      }
    }

    await this.prismaService.restaurant.update({
      where: { id },
      data: { status: 'DELETED' },
    });

    await this.logStatusChange(
      id,
      restaurant.status,
      'DELETED',
      userId,
      'Restaurant deleted',
    );

    return {
      success: true,
      message: 'Restaurant deleted successfully',
    };
  }

  async assignStaff(ownerId: string, restaurantId: string, userId: string, role: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== ownerId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: ownerId },
        select: { role: true },
      });
      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('Only the restaurant owner or admin can assign staff');
      }
    }

    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, email: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!['RESTAURANT_MANAGER', 'RESTAURANT_STAFF'].includes(user.role)) {
      throw new ConflictException('User must have RESTAURANT_MANAGER or RESTAURANT_STAFF role');
    }

    const existing = await this.prismaService.restaurantStaff.findUnique({
      where: { restaurantId_userId: { restaurantId, userId } },
    });

    if (existing) {
      throw new ConflictException('User is already assigned to this restaurant');
    }

    const staff = await this.prismaService.restaurantStaff.create({
      data: {
        restaurantId,
        userId,
        role,
      },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } } },
    });

    return {
      success: true,
      message: 'Staff assigned successfully',
      data: staff,
    };
  }

  async listStaff(requesterId: string, restaurantId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const requester = await this.prismaService.user.findUnique({
      where: { id: requesterId },
      select: { role: true },
    });

    if (restaurant.ownerId !== requesterId) {
      if (requester?.role !== 'ADMIN' && requester?.role !== 'SUPER_ADMIN' && requester?.role !== 'RESTAURANT_MANAGER') {
        throw new ForbiddenException('Access denied');
      }
    }

    const staff = await this.prismaService.restaurantStaff.findMany({
      where: { restaurantId, isActive: true },
      include: { user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      message: 'Staff list retrieved successfully',
      data: staff,
    };
  }

  async removeStaff(requesterId: string, staffId: string) {
    const staff = await this.prismaService.restaurantStaff.findUnique({
      where: { id: staffId },
      include: { restaurant: { select: { id: true, ownerId: true } } },
    });

    if (!staff || !staff.isActive) {
      throw new NotFoundException('Staff assignment not found');
    }

    const requester = await this.prismaService.user.findUnique({
      where: { id: requesterId },
      select: { role: true },
    });

    if (staff.restaurant.ownerId !== requesterId) {
      if (requester?.role !== 'ADMIN' && requester?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('Only the restaurant owner or admin can remove staff');
      }
    }

    await this.prismaService.restaurantStaff.update({
      where: { id: staffId },
      data: { isActive: false },
    });

    return {
      success: true,
      message: 'Staff removed successfully',
    };
  }

  private async logStatusChange(
    restaurantId: string,
    fromStatus: string | null,
    toStatus: string,
    changedBy: string,
    reason?: string
  ) {
    await this.prismaService.restaurantStatusHistory.create({
      data: {
        restaurantId,
        fromStatus: fromStatus as any,
        toStatus: toStatus as any,
        changedBy,
        reason,
      },
    });
  }

  private formatRestaurant(restaurant: any) {
    return {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      description: restaurant.description,
      logo: restaurant.logo,
      coverImage: restaurant.coverImage,
      phone: restaurant.phone,
      email: restaurant.email,
      addressLine: restaurant.addressLine,
      city: restaurant.city,
      state: restaurant.state,
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
      deliveryFee: restaurant.deliveryFee,
      minimumOrder: restaurant.minimumOrder,
      preparationTime: restaurant.preparationTime,
      isDeliveryAvailable: restaurant.isDeliveryAvailable,
      isPickupAvailable: restaurant.isPickupAvailable,
      allowsScheduling: restaurant.allowsScheduling,
      isOpen: restaurant.isOpen,
      status: restaurant.status,
      ownerId: restaurant.ownerId,
      rating: restaurant.rating,
      ratingCount: restaurant.ratingCount,
      createdAt: restaurant.createdAt,
      updatedAt: restaurant.updatedAt,
    };
  }
}
