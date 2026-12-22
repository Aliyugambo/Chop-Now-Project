import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, restaurantId: string, dto: any) {
    const table = dto.tableId ? await this.prisma.restaurantTable.findUnique({ where: { id: dto.tableId } }) : null;
    if (dto.tableId && (!table || table.restaurantId !== restaurantId)) throw new BadRequestException('Invalid table');
    if (table && dto.partySize > table.capacity) throw new BadRequestException('Party size exceeds table capacity');

    const reservedAt = new Date(dto.reservedAt);
    // conflict check
    const conflict = await this.prisma.reservation.findFirst({
      where: { restaurantId, reservedAt, status: { notIn: ['CANCELLED', 'NO_SHOW', 'COMPLETED'] }, ...(dto.tableId ? { tableId: dto.tableId } : {}) },
    });
    if (conflict) throw new BadRequestException('Time slot already booked');

    const r = await this.prisma.reservation.create({ data: { userId, restaurantId, tableId: dto.tableId, partySize: dto.partySize, reservedAt, notes: dto.notes } });
    return { success: true, message: 'Reservation created', data: r };
  }

  async list(userId: string) {
    const items = await this.prisma.reservation.findMany({ where: { userId }, orderBy: { reservedAt: 'desc' } });
    return { success: true, message: 'Reservations', data: items };
  }

  async get(id: string, userId?: string) {
    const r = await this.prisma.reservation.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Not found');
    if (userId && r.userId !== userId) throw new BadRequestException('Forbidden');
    return { success: true, message: 'Reservation', data: r };
  }

  async cancel(id: string, userId: string) {
    const r = await this.prisma.reservation.findUnique({ where: { id } });
    if (!r || r.userId !== userId) throw new BadRequestException('Forbidden');
    const updated = await this.prisma.reservation.update({ where: { id }, data: { status: 'CANCELLED' } });
    return { success: true, message: 'Cancelled', data: updated };
  }

  async vendorList(restaurantId?: string) {
    const where = restaurantId ? { restaurantId } : {};
    const items = await this.prisma.reservation.findMany({ where, orderBy: { reservedAt: 'asc' } });
    return { success: true, message: 'Reservations', data: items };
  }

  async setStatus(id: string, status: string) {
    const updated = await this.prisma.reservation.update({ where: { id }, data: { status } });
    return { success: true, message: status, data: updated };
  }
}
