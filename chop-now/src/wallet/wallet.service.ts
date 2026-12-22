import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreate(userId: string) {
    let w = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!w) w = await this.prisma.wallet.create({ data: { userId } });
    return w;
  }

  async get(userId: string) {
    const w = await this.getOrCreate(userId);
    return { success: true, message: 'Wallet', data: w };
  }

  async transactions(userId: string) {
    const w = await this.getOrCreate(userId);
    const txs = await this.prisma.walletTransaction.findMany({ where: { walletId: w.id }, orderBy: { createdAt: 'desc' } });
    return { success: true, message: 'Transactions', data: txs };
  }

  async credit(userId: string, amount: number, reference: string, description?: string) {
    if (amount <= 0) throw new BadRequestException('Invalid amount');
    const w = await this.getOrCreate(userId);
    const existing = await this.prisma.walletTransaction.findUnique({ where: { reference } });
    if (existing) return { success: true, message: 'Already processed', data: existing };

    const result = await this.prisma.$transaction(async (tx) => {
      const t = await tx.walletTransaction.create({ data: { walletId: w.id, type: 'CREDIT', amount, reference, description } });
      await tx.wallet.update({ where: { id: w.id }, data: { balance: { increment: amount } } });
      return t;
    });
    return { success: true, message: 'Credited', data: result };
  }

  async debit(userId: string, amount: number, reference: string, description?: string) {
    if (amount <= 0) throw new BadRequestException('Invalid amount');
    const w = await this.getOrCreate(userId);
    const existing = await this.prisma.walletTransaction.findUnique({ where: { reference } });
    if (existing) return { success: true, message: 'Already processed', data: existing };

    if (w.balance < amount) throw new BadRequestException('Insufficient balance');

    const result = await this.prisma.$transaction(async (tx) => {
      const t = await tx.walletTransaction.create({ data: { walletId: w.id, type: 'DEBIT', amount, reference, description } });
      await tx.wallet.update({ where: { id: w.id }, data: { balance: { decrement: amount } } });
      return t;
    });
    return { success: true, message: 'Debited', data: result };
  }
}
