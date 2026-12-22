import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class GroupOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, restaurantId: string, dto: any) {
    const r = await this.prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!r) throw new NotFoundException('Restaurant not found');
    const shareCode = crypto.randomBytes(6).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + (dto.expiresInMinutes ?? 60) * 60000);
    const go = await this.prisma.groupOrder.create({ data: { ownerId: userId, restaurantId, shareCode, expiresAt } });
    await this.prisma.groupOrderParticipant.create({ data: { groupOrderId: go.id, userId } });
    return { success: true, message: 'Created', data: go };
  }

  async get(id: string) {
    const go = await this.prisma.groupOrder.findUnique({ where: { id }, include: { participants: true } });
    if (!go) throw new NotFoundException('Not found');
    return { success: true, message: 'Group order', data: go };
  }

  async join(userId: string, shareCode: string) {
    const go = await this.prisma.groupOrder.findUnique({ where: { shareCode } });
    if (!go) throw new NotFoundException('Invalid code');
    if (go.status !== 'OPEN') throw new BadRequestException('Group locked');
    if (go.expiresAt < new Date()) throw new BadRequestException('Expired');
    try {
      await this.prisma.groupOrderParticipant.create({ data: { groupOrderId: go.id, userId } });
    } catch {}
    return { success: true, message: 'Joined', data: go };
  }

  async lock(userId: string, id: string) {
    const go = await this.prisma.groupOrder.findUnique({ where: { id } });
    if (!go) throw new NotFoundException('Not found');
    if (go.ownerId !== userId) throw new ForbiddenException('Only owner can lock');
    const updated = await this.prisma.groupOrder.update({ where: { id }, data: { status: 'LOCKED' } });
    return { success: true, message: 'Locked', data: updated };
  }

  async checkout(userId: string, id: string) {
    const go = await this.prisma.groupOrder.findUnique({ where: { id } });
    if (!go) throw new NotFoundException('Not found');
    if (go.status !== 'LOCKED') throw new BadRequestException('Group not locked');
    return { success: true, message: 'Checkout initiated', data: go };
  }

  async cancel(userId: string, id: string) {
    const go = await this.prisma.groupOrder.findUnique({ where: { id } });
    if (!go) throw new NotFoundException('Not found');
    if (go.ownerId !== userId) throw new ForbiddenException('Only owner can cancel');
    const updated = await this.prisma.groupOrder.update({ where: { id }, data: { status: 'CANCELLED' } });
    return { success: true, message: 'Cancelled', data: updated };
  }
}
