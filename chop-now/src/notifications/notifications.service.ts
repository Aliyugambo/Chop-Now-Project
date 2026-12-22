import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService, @InjectQueue('notifications') private readonly queue: Queue) {}

  async list(userId: string) {
    const items = await this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { success: true, message: 'Notifications', data: items };
  }

  async markRead(userId: string, id: string) {
    await this.prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
    return { success: true, message: 'Marked read' };
  }

  async readAll(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
    return { success: true, message: 'All read' };
  }

  async getPrefs(userId: string) {
    let p = await this.prisma.notificationPreference.findUnique({ where: { userId } });
    if (!p) p = await this.prisma.notificationPreference.create({ data: { userId } });
    return { success: true, message: 'Preferences', data: p };
  }

  async updatePrefs(userId: string, dto: any) {
    const p = await this.prisma.notificationPreference.upsert({ where: { userId }, update: dto, create: { userId, ...dto } });
    return { success: true, message: 'Updated', data: p };
  }

  async notify(userId: string, type: string, title: string, body: string) {
    const prefs = await this.getPrefs(userId);
    const p = prefs.data as any;
    if (p.inApp) await this.prisma.notification.create({ data: { userId, type, title, body } });
    await this.queue.add('deliver', { userId, type, title, body, prefs: p }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } });
    return { success: true };
  }
}
