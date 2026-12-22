import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: any) {
    const t = await this.prisma.supportTicket.create({ data: { userId, subject: dto.subject, priority: dto.priority || 'MEDIUM' } });
    if (dto.message) await this.prisma.supportMessage.create({ data: { ticketId: t.id, senderId: userId, body: dto.message } });
    return { success: true, message: 'Ticket created', data: t };
  }
  async listMine(userId: string) {
    const items = await this.prisma.supportTicket.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return { success: true, message: 'Tickets', data: items };
  }
  async get(id: string, userId?: string) {
    const t = await this.prisma.supportTicket.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: 'asc' } } } });
    if (!t) throw new NotFoundException('Not found');
    if (userId && t.userId !== userId) throw new ForbiddenException('Forbidden');
    return { success: true, message: 'Ticket', data: t };
  }
  async addMessage(id: string, senderId: string, body: string) {
    const t = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Not found');
    const m = await this.prisma.supportMessage.create({ data: { ticketId: id, senderId, body } });
    return { success: true, message: 'Message added', data: m };
  }
  async close(id: string, userId: string) {
    const t = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!t || t.userId !== userId) throw new ForbiddenException('Forbidden');
    const updated = await this.prisma.supportTicket.update({ where: { id }, data: { status: 'CLOSED' } });
    return { success: true, message: 'Closed', data: updated };
  }
  async adminList() {
    const items = await this.prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } });
    return { success: true, message: 'Tickets', data: items };
  }
  async adminUpdate(id: string, dto: any) {
    const updated = await this.prisma.supportTicket.update({ where: { id }, data: { status: dto.status, priority: dto.priority, agentId: dto.agentId } });
    return { success: true, message: 'Updated', data: updated };
  }
}
