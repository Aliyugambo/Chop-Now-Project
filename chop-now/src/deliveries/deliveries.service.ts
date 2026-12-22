import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { OrderGateway } from '@/orders/order.gateway';

const TRANSITIONS: Record<string,string[]> = {
  UNASSIGNED: ['ASSIGNED'],
  ASSIGNED: ['ACCEPTED','UNASSIGNED'],
  ACCEPTED: ['ARRIVED_AT_RESTAURANT'],
  ARRIVED_AT_RESTAURANT: ['PICKED_UP'],
  PICKED_UP: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
};

@Injectable()
export class DeliveriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orderGateway: OrderGateway,
  ) {}

  private async get(id: string) {
    const d = await this.prisma.delivery.findUnique({ where: { id }, include: { order: true, rider: true } });
    if (!d) throw new NotFoundException('Delivery not found');
    return d;
  }

  async assign(id: string, riderId: string) {
    const d = await this.get(id);
    if (!TRANSITIONS[d.status].includes('ASSIGNED')) throw new BadRequestException('Invalid transition');
    const rider = await this.prisma.rider.findUnique({ where: { id: riderId } });
    if (!rider || rider.status === 'SUSPENDED') throw new ForbiddenException('Rider not eligible');
    const updated = await this.prisma.delivery.update({ where: { id }, data: { riderId, status: 'ASSIGNED' } });
    await this.prisma.deliveryStatusHistory.create({ data: { deliveryId: id, status: 'ASSIGNED', changedBy: 'system' } });
    return { success: true, message: 'Assigned', data: updated };
  }

  async unassign(id: string) {
    const d = await this.get(id);
    if (d.status !== 'ASSIGNED' && d.status !== 'ACCEPTED') throw new BadRequestException('Cannot unassign');
    const updated = await this.prisma.delivery.update({ where: { id }, data: { riderId: null, status: 'UNASSIGNED' } });
    await this.prisma.deliveryStatusHistory.create({ data: { deliveryId: id, status: 'UNASSIGNED', changedBy: 'system' } });
    return { success: true, message: 'Unassigned', data: updated };
  }

  async accept(id: string, userId: string) {
    const d = await this.get(id);
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider || d.riderId !== rider.id) throw new ForbiddenException('Not assigned rider');
    if (!TRANSITIONS[d.status].includes('ACCEPTED')) throw new BadRequestException('Invalid transition');
    if (d.order.vendorStatus !== 'READY_FOR_PICKUP') {
      throw new BadRequestException('Vendor has not marked the order ready');
    }
    const updated = await this.prisma.delivery.update({ where: { id }, data: { status: 'ACCEPTED' } });
    await this.prisma.deliveryStatusHistory.create({ data: { deliveryId: id, status: 'ACCEPTED', changedBy: userId } });
    return { success: true, message: 'Accepted', data: updated };
  }

  async arrived(id: string, userId: string) { return this.transition(id, userId, 'ARRIVED_AT_RESTAURANT'); }
  async pickup(id: string, userId: string) { return this.transition(id, userId, 'PICKED_UP'); }
  async outForDelivery(id: string, userId: string) { return this.transition(id, userId, 'OUT_FOR_DELIVERY'); }
  async delivered(id: string, userId: string) { return this.transition(id, userId, 'DELIVERED'); }

  private async transition(id: string, userId: string, to: string) {
    const d = await this.get(id);
    const rider = await this.prisma.rider.findUnique({ where: { userId } });
    if (!rider || d.riderId !== rider.id) throw new ForbiddenException('Not assigned rider');
    if (!TRANSITIONS[d.status].includes(to)) throw new BadRequestException('Invalid transition');
    const orderStatusByDeliveryStatus: Record<string, 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED'> = {
      PICKED_UP: 'PICKED_UP',
      OUT_FOR_DELIVERY: 'IN_TRANSIT',
      DELIVERED: 'DELIVERED',
    };
    const nextOrderStatus = orderStatusByDeliveryStatus[to];
    const updated = await this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.update({ where: { id }, data: { status: to } });
      await tx.deliveryStatusHistory.create({ data: { deliveryId: id, status: to, changedBy: userId } });
      if (nextOrderStatus) {
        await tx.order.update({ where: { id: d.orderId }, data: { status: nextOrderStatus } });
        await tx.orderStatusHistory.create({
          data: {
            orderId: d.orderId,
            status: nextOrderStatus,
            note: `Delivery status changed to ${to}`,
            changedBy: userId,
          },
        });
      }
      return delivery;
    });
    if (nextOrderStatus) {
      this.orderGateway.emitOrderStatusChanged({
        id: d.order.id,
        orderNumber: d.order.orderNumber,
        userId: d.order.userId,
        restaurantId: d.order.restaurantId,
        status: nextOrderStatus,
      });
    }
    return { success: true, message: to, data: updated };
  }
}
