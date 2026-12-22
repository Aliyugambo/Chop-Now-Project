import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/database/prisma.service';
import * as crypto from 'crypto';
import { VendorStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private get secretKey(): string {
    const key = this.config.get<string>('paystack.secretKey');
    if (!key) throw new BadRequestException('Paystack secret key not configured');
    return key;
  }

  async initialize(userId: string, orderId: string, callbackUrl?: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.total <= 0) throw new BadRequestException('Invalid order amount');

    const existingPayment = await this.prisma.payment.findFirst({
      where: { orderId: order.id, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
    const successfulPayment = await this.prisma.payment.findFirst({
      where: { orderId: order.id, status: 'SUCCESSFUL' },
    });
    if (successfulPayment) throw new BadRequestException('Payment already completed');

    const reference = `CHP-PAY-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const amountKobo = Math.round(order.total * 100);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    const email = user?.email;
    if (!email) throw new BadRequestException('User email required');

    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: 'NGN',
        reference,
        callback_url:
          callbackUrl
          || this.config.get<string>('paystack.callbackUrl')
          || 'chopnow://payment/callback',
        metadata: { orderId: order.id, userId },
      }),
    });

    const json: any = await res.json();
    if (!json?.status) throw new BadRequestException(json?.message || 'Paystack init failed');

    const paymentData = {
      amount: order.total,
      currency: 'NGN',
      method: 'CARD' as const,
      status: 'PENDING' as const,
      reference,
      provider: 'paystack',
      providerReference: json.data.reference,
    };

    if (existingPayment) {
      await this.prisma.payment.update({
        where: { id: existingPayment.id },
        data: paymentData,
      });
    } else {
      await this.prisma.payment.create({
        data: {
          orderId: order.id,
          ...paymentData,
        },
      });
    }

    return {
      success: true,
      message: 'Payment initialized',
      data: {
        authorizationUrl: json.data.authorization_url,
        accessCode: json.data.access_code,
        reference,
      },
    };
  }

  async verify(reference: string, userId?: string) {
    const payment = await this.prisma.payment.findUnique({ where: { reference } });
    if (!payment) throw new NotFoundException('Payment not found');

    const res = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${this.secretKey}` },
    });
    const json: any = await res.json();
    if (!json?.status) throw new BadRequestException(json?.message || 'Verification failed');

    const data = json.data;
    const order = await this.prisma.order.findUnique({ where: { id: payment.orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const expectedAmountKobo = Math.round(order.total * 100);
    if (data.amount !== expectedAmountKobo) throw new BadRequestException('Amount mismatch');
    if (data.currency !== 'NGN') throw new BadRequestException('Currency mismatch');
    if (data.reference !== reference) throw new BadRequestException('Reference mismatch');

    const paid = data.status === 'success';

    if (paid) {
      if (payment.status !== 'SUCCESSFUL') {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'SUCCESSFUL', providerReference: data.reference, paidAt: new Date(data.paid_at || Date.now()) },
        });
      }
    } else {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });
    }

    return { success: true, message: 'Payment verified', data: { status: data.status, reference } };
  }

  async webhook(rawBody: string, signature: string) {
    const secret = this.config.get<string>('paystack.webhookSecret') || this.secretKey;
    const hash = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
    if (hash !== signature) throw new UnauthorizedException('Invalid signature');

    const event = JSON.parse(rawBody);
    if (event.event !== 'charge.success') {
      return { success: true, message: 'Event ignored' };
    }
    const data = event.data;
    const reference = data.reference;
    const payment = await this.prisma.payment.findUnique({ where: { reference } });
    if (!payment) return { success: true, message: 'Unknown payment' };

    // idempotency
    if (payment.status === 'SUCCESSFUL') return { success: true, message: 'Already processed' };

    const order = await this.prisma.order.findUnique({ where: { id: payment.orderId } });
    if (!order) return { success: true, message: 'Order not found' };

    const expectedAmountKobo = Math.round(order.total * 100);
    if (data.amount !== expectedAmountKobo || data.currency !== 'NGN') {
      await this.prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      return { success: true, message: 'Verification failed' };
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'SUCCESSFUL', providerReference: data.reference, paidAt: new Date(data.paid_at || Date.now()) },
    });

    return { success: true, message: 'Webhook processed' };
  }
  async refund(userId: string, paymentId: string, amount?: number, reason?: string, roles: string[] = []) {
    const isAdmin = roles.includes('ADMIN') || roles.includes('SUPER_ADMIN') || roles.includes('SUPPORT_AGENT');
    if (!isAdmin) throw new (require('@nestjs/common').ForbiddenException)('Not authorized');

    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId }, include: { refunds: true } });
    if (!payment) throw new (require('@nestjs/common').NotFoundException)('Payment not found');
    if (payment.status !== 'SUCCESSFUL') throw new (require('@nestjs/common').BadRequestException)('Payment not refundable');

    const alreadyRefunded = (payment.refunds || []).reduce((s: number, r: any) => s + r.amount, 0);
    const refundAmount = amount ?? payment.amount;
    if (refundAmount <= 0) throw new (require('@nestjs/common').BadRequestException)('Invalid amount');
    if (alreadyRefunded + refundAmount > payment.amount) throw new (require('@nestjs/common').BadRequestException)('Refund exceeds paid amount');

    // idempotency: if a refund with same amount+reason exists, return it
    const existing = (payment.refunds || []).find((r: any) => r.amount === refundAmount && r.reason === (reason || null) && r.status === 'SUCCESSFUL');
    if (existing) return { success: true, message: 'Refund already processed', data: existing };

    const result = await this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: { paymentId, orderId: payment.orderId, amount: refundAmount, reason: reason || null, status: 'SUCCESSFUL', initiatedBy: userId },
      });
      const newRefunded = alreadyRefunded + refundAmount;
      if (newRefunded >= payment.amount) {
        await tx.payment.update({ where: { id: payment.id }, data: { status: 'REFUNDED' } });
        const order = await tx.order.findUnique({ where: { id: payment.orderId } });
        if (order && order.status !== 'CANCELLED') {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'REFUNDED', vendorStatus: VendorStatus.CANCELLED },
          });
          await tx.orderStatusHistory.create({ data: { orderId: order.id, status: 'REFUNDED', note: `Refund: ${reason || ''}`, changedBy: userId } });
          await tx.vendorStatusHistory.create({
            data: {
              orderId: order.id,
              status: VendorStatus.CANCELLED,
              note: `Refunded: ${reason || ''}`,
              changedBy: userId,
            },
          });
        }
      }
      return refund;
    });

    return { success: true, message: 'Refund processed', data: result };
  }

  async listRefunds(orderId: string) {
    const refunds = await this.prisma.refund.findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } });
    return { success: true, message: 'Refunds retrieved', data: refunds };
  }

}
