import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateDeliveryZoneDto, UpdateDeliveryZoneDto } from './dto';

@Injectable()
export class DeliveryZoneService {
  private readonly logger = new Logger(DeliveryZoneService.name);

  constructor(private readonly prismaService: PrismaService) {}

  private formatZone(zone: any) {
    return {
      id: zone.id,
      restaurantId: zone.restaurantId,
      centerLatitude: zone.centerLatitude,
      centerLongitude: zone.centerLongitude,
      radiusKm: zone.radiusKm,
      deliveryFee: zone.deliveryFee,
      minimumOrder: zone.minimumOrder,
      isActive: zone.isActive,
      createdAt: zone.createdAt,
      updatedAt: zone.updatedAt,
    };
  }

  private haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  async findAll(restaurantId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const zones = await this.prismaService.deliveryZone.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      message: 'Delivery zones retrieved successfully',
      data: zones.map((zone) => this.formatZone(zone)),
    };
  }

  async create(userId: string, restaurantId: string, dto: CreateDeliveryZoneDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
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
        throw new ForbiddenException(
          'You do not have permission to create delivery zones for this restaurant'
        );
      }
    }

    const zone = await this.prismaService.deliveryZone.create({
      data: {
        restaurantId,
        centerLatitude: dto.centerLatitude,
        centerLongitude: dto.centerLongitude,
        radiusKm: dto.radiusKm,
        deliveryFee: dto.deliveryFee ?? 0,
        minimumOrder: dto.minimumOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    this.logger.log(`Delivery zone created for restaurant ${restaurantId} by user ${userId}`);

    return {
      success: true,
      message: 'Delivery zone created successfully',
      data: this.formatZone(zone),
    };
  }

  async update(userId: string, restaurantId: string, zoneId: string, dto: UpdateDeliveryZoneDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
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
        throw new ForbiddenException(
          'You do not have permission to update delivery zones for this restaurant'
        );
      }
    }

    const existingZone = await this.prismaService.deliveryZone.findUnique({
      where: { id: zoneId },
      select: { id: true, restaurantId: true },
    });

    if (!existingZone) {
      throw new NotFoundException('Delivery zone not found');
    }

    if (existingZone.restaurantId !== restaurantId) {
      throw new NotFoundException('Delivery zone not found for this restaurant');
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const zone = await this.prismaService.deliveryZone.update({
      where: { id: zoneId },
      data: dto,
    });

    return {
      success: true,
      message: 'Delivery zone updated successfully',
      data: this.formatZone(zone),
    };
  }

  async remove(userId: string, restaurantId: string, zoneId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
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
        throw new ForbiddenException(
          'You do not have permission to delete delivery zones for this restaurant'
        );
      }
    }

    const existingZone = await this.prismaService.deliveryZone.findUnique({
      where: { id: zoneId },
      select: { id: true, restaurantId: true },
    });

    if (!existingZone) {
      throw new NotFoundException('Delivery zone not found');
    }

    if (existingZone.restaurantId !== restaurantId) {
      throw new NotFoundException('Delivery zone not found for this restaurant');
    }

    await this.prismaService.deliveryZone.delete({
      where: { id: zoneId },
    });

    return {
      success: true,
      message: 'Delivery zone deleted successfully',
    };
  }

  async calculateDeliveryFee(restaurantId: string, latitude: number, longitude: number) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, isDeliveryAvailable: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (!restaurant.isDeliveryAvailable) {
      throw new BadRequestException('Delivery is not available for this restaurant');
    }

    const zones = await this.prismaService.deliveryZone.findMany({
      where: {
        restaurantId,
        isActive: true,
      },
    });

    const activeZones = zones.filter((z) => z.isActive);

    if (activeZones.length === 0) {
      throw new BadRequestException('No active delivery zones configured for this restaurant');
    }

    let bestZone: any = null;
    let minDistance = Infinity;

    for (const zone of activeZones) {
      const distance = this.haversineDistance(
        latitude,
        longitude,
        zone.centerLatitude,
        zone.centerLongitude
      );

      if (distance <= zone.radiusKm + 0.001) {
        if (distance < minDistance) {
          minDistance = distance;
          bestZone = zone;
        }
      }
    }

    if (!bestZone) {
      const nearestZone = activeZones.reduce((nearest: any, zone: any) => {
        const distance = this.haversineDistance(
          latitude,
          longitude,
          zone.centerLatitude,
          zone.centerLongitude
        );
        if (!nearest || distance < nearest.distance) {
          return { zone, distance };
        }
        return nearest;
      }, null);

      throw new BadRequestException(
        `Delivery not available to this location. Nearest zone is ${nearestZone.distance.toFixed(1)} km away (radius: ${nearestZone.zone.radiusKm} km)`
      );
    }

    return {
      success: true,
      message: 'Delivery fee calculated successfully',
      data: {
        deliveryFee: bestZone.deliveryFee,
        minimumOrder: bestZone.minimumOrder,
        distanceKm: parseFloat(minDistance.toFixed(2)),
        zoneId: bestZone.id,
        isWithinZone: true,
      },
    };
  }
}
