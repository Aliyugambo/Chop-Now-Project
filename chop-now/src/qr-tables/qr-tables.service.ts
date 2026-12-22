import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class QrTablesService {
  constructor(private readonly prisma: PrismaService) {}

  async vendorCreate(restaurantId: string, dto: any) {
    const t = await this.prisma.restaurantTable.create({ data: { restaurantId, name: dto.name, capacity: dto.capacity } });
    return { success: true, message: 'Created', data: t };
  }
  async vendorList(restaurantId: string) {
    const items = await this.prisma.restaurantTable.findMany({ where: { restaurantId } });
    return { success: true, message: 'Tables', data: items };
  }
  async vendorUpdate(id: string, dto: any) {
    const t = await this.prisma.restaurantTable.update({ where: { id }, data: { name: dto.name, capacity: dto.capacity } });
    return { success: true, message: 'Updated', data: t };
  }
  async vendorDelete(id: string) {
    await this.prisma.restaurantTable.delete({ where: { id } });
    return { success: true, message: 'Deleted' };
  }
  async getByToken(token: string) {
    const t = await this.prisma.restaurantTable.findUnique({ where: { qrToken: token }, include: { restaurant: { select: { id: true, name: true, slug: true } } } });
    if (!t) throw new NotFoundException('Table not found');
    return { success: true, message: 'Table', data: { id: t.id, name: t.name, restaurant: t.restaurant } };
  }
  async orderByToken(token: string, dto: any) {
    const t = await this.getByToken(token);
    // delegate order creation not implemented fully; return placeholder
    return { success: true, message: 'Order accepted', data: { tableId: t.data.id, items: dto.items } };
  }
}
