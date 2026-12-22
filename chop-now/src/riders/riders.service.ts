import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class RidersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: any) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'RIDER') {
      throw new ForbiddenException('Only rider accounts can create a rider profile');
    }
    const existing = await this.prisma.rider.findUnique({ where: { userId } });
    if (existing) throw new BadRequestException('Rider profile already exists');
    const rider = await this.prisma.rider.create({ data: { userId, vehicleType: dto.vehicleType, vehiclePlate: dto.vehiclePlate, documents: dto.documents } });
    return { success: true, message: 'Rider created', data: rider };
  }

  async me(userId: string) {
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider) throw new NotFoundException('Rider not found');
    return { success: true, message: 'Rider retrieved', data: rider };
  }

  async updateMe(userId: string, dto: any) {
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider) throw new NotFoundException('Rider not found');
    const updated = await this.prisma.rider.update({ where: { userId }, data: { vehicleType: dto.vehicleType ?? rider.vehicleType, vehiclePlate: dto.vehiclePlate ?? rider.vehiclePlate, documents: dto.documents ?? rider.documents } });
    return { success: true, message: 'Rider updated', data: updated };
  }

  async setOnline(userId: string) {
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider) throw new NotFoundException('Rider not found');
    if (!rider.isVerified) throw new ForbiddenException('Rider not verified');
    if (rider.status === 'SUSPENDED') throw new ForbiddenException('Rider suspended');
    const updated = await this.prisma.rider.update({ where: { userId }, data: { status: 'ONLINE' } });
    return { success: true, message: 'Online', data: updated };
  }

  async setOffline(userId: string) {
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider) throw new NotFoundException('Rider not found');
    const updated = await this.prisma.rider.update({ where: { userId }, data: { status: 'OFFLINE' } });
    return { success: true, message: 'Offline', data: updated };
  }

  async deliveries(userId: string) {
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider) throw new NotFoundException('Rider not found');
    const deliveries = await this.prisma.delivery.findMany({
      where: { riderId: rider.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        order: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, phone: true } },
            restaurant: {
              select: {
                id: true,
                name: true,
                phone: true,
                addressLine: true,
                city: true,
                state: true,
                latitude: true,
                longitude: true,
              },
            },
            items: true,
          },
        },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });
    return { success: true, message: 'Deliveries', data: deliveries };
  }
}
