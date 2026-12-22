import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  private async account(userId: string) {
    let a = await this.prisma.loyaltyAccount.findUnique({ where: { userId } });
    if (!a) a = await this.prisma.loyaltyAccount.create({ data: { userId } });
    return a;
  }

  async get(userId: string) {
    const a = await this.account(userId);
    return { success: true, message: 'Loyalty', data: a };
  }

  async transactions(userId: string) {
    const a = await this.account(userId);
    const txs = await this.prisma.loyaltyTransaction.findMany({ where: { accountId: a.id }, orderBy: { createdAt: 'desc' } });
    return { success: true, message: 'Transactions', data: txs };
  }

  async rewards() {
    const r = await this.prisma.loyaltyReward.findMany({ where: { active: true } });
    return { success: true, message: 'Rewards', data: r };
  }

  async redeem(userId: string, rewardId: string) {
    const reward = await this.prisma.loyaltyReward.findUnique({ where: { id: rewardId } });
    if (!reward || !reward.active) throw new BadRequestException('Reward unavailable');
    const a = await this.account(userId);
    const existing = await this.prisma.loyaltyRedemption.findUnique({ where: { userId_rewardId: { userId, rewardId } } });
    if (existing) throw new BadRequestException('Already redeemed');
    if (a.points < reward.costPoints) throw new BadRequestException('Insufficient points');

    const ref = `LOYALTY-REDEEM-${userId}-${rewardId}`;
    const existingTx = await this.prisma.loyaltyTransaction.findUnique({ where: { reference: ref } });
    if (existingTx) return { success: true, message: 'Already processed', data: existingTx };

    const result = await this.prisma.$transaction(async (tx) => {
      const t = await tx.loyaltyTransaction.create({ data: { accountId: a.id, type: 'REDEEM', points: -reward.costPoints, reference: ref, description: reward.name } });
      await tx.loyaltyAccount.update({ where: { id: a.id }, data: { points: { decrement: reward.costPoints } } });
      await tx.loyaltyRedemption.create({ data: { userId, rewardId, reference: ref } });
      return t;
    });
    return { success: true, message: 'Redeemed', data: result };
  }

  async earn(userId: string, points: number, reference: string, description?: string) {
    if (points <= 0) return;
    const a = await this.account(userId);
    const existing = await this.prisma.loyaltyTransaction.findUnique({ where: { reference } });
    if (existing) return;
    await this.prisma.$transaction(async (tx) => {
      await tx.loyaltyTransaction.create({ data: { accountId: a.id, type: 'EARN', points, reference, description } });
      await tx.loyaltyAccount.update({ where: { id: a.id }, data: { points: { increment: points } } });
    });
  }
}
