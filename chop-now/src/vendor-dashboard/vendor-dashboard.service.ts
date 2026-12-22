import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { VendorStatus } from '@prisma/client';
import { OrderGateway } from '@/orders/order.gateway';

@Injectable()
export class VendorDashboardService {
  private readonly logger = new Logger(VendorDashboardService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orderGateway: OrderGateway,
  ) {}

  private async ensureOwner(userId: string, restaurantId: string) {
    const r = await this.prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!r || r.ownerId !== userId) throw new (require('@nestjs/common').ForbiddenException)('Not authorized for this restaurant');
  }

  private dateRange(filter: string, from?: string, to?: string) {
    if (filter === 'all') return {};
    const now = new Date();
    const start = new Date(now);
    if (filter === 'today') { start.setHours(0,0,0,0); }
    else if (filter === 'yesterday') { start.setDate(start.getDate()-1); start.setHours(0,0,0,0); }
    else if (filter === 'last7Days') { start.setDate(start.getDate()-7); }
    else if (filter === 'last30Days') { start.setDate(start.getDate()-30); }
    else if (filter === 'custom' && from) { return { gte: new Date(from), lte: to ? new Date(to) : now }; }
    return { gte: start };
  }

  async summary(userId: string, restaurantId: string, filter = 'today', from?: string, to?: string) {
    await this.ensureOwner(userId, restaurantId);
    const range = this.dateRange(filter, from, to);
    const where: any = {
      restaurantId,
      ...('createdAt' in range ? { createdAt: range } : {}),
    };
    const [total, completed, cancelled, pending, agg] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.count({ where: { ...where, status: 'DELIVERED' } }),
      this.prisma.order.count({ where: { ...where, status: 'CANCELLED' } }),
      this.prisma.order.count({ where: { ...where, status: 'PENDING' } }),
      this.prisma.order.aggregate({ where, _sum: { total: true }, _avg: { total: true } }),
    ]);
    return { success: true, message: 'Summary', data: { totalOrders: total, completedOrders: completed, cancelledOrders: cancelled, pendingOrders: pending, revenue: agg._sum.total || 0, averageOrderValue: agg._avg.total || 0 } };
  }

  async orders(userId: string, restaurantId: string, filter = 'today', from?: string, to?: string) {
    await this.ensureOwner(userId, restaurantId);
    const range = this.dateRange(filter, from, to);
    const items = await this.prisma.order.findMany({
      where: { restaurantId, ...('createdAt' in range ? { createdAt: range } : {}) },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        items: true,
        payments: true,
      },
    });
    return { success: true, message: 'Orders', data: items };
  }

  async financials(userId: string, restaurantId: string, filter = 'all', from?: string, to?: string) {
    await this.ensureOwner(userId, restaurantId);
    const range = this.dateRange(filter, from, to);
    const where: any = {
      restaurantId,
      ...('createdAt' in range ? { createdAt: range } : {}),
    };

    const [orders, statusRows, monthlyRows] = await Promise.all([
      this.prisma.order.findMany({
        where,
        select: {
          status: true,
          total: true,
          createdAt: true,
        },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        _sum: { total: true },
      }),
      this.prisma.order.findMany({
        where,
        select: { total: true, createdAt: true },
      }),
    ]);

    const completedOrders = orders.filter((order) => order.status === 'DELIVERED').length;
    const cancelledOrders = orders.filter((order) => order.status === 'CANCELLED').length;
    const pendingOrders = orders.filter((order) => order.status === 'PENDING').length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
    const monthlyMap = new Map<string, { revenue: number; orders: number }>();

    for (const order of monthlyRows) {
      const month = order.createdAt.toLocaleString('en-US', {
        month: 'short',
        year: 'numeric',
      });
      const current = monthlyMap.get(month) ?? { revenue: 0, orders: 0 };
      current.revenue += order.total;
      current.orders += 1;
      monthlyMap.set(month, current);
    }

    return {
      success: true,
      message: 'Financials',
      data: {
        totalOrders: orders.length,
        totalRevenue,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        averageOrderValue: orders.length ? totalRevenue / orders.length : 0,
        ordersByStatus: statusRows.map((row) => ({
          status: row.status,
          count: row._count._all,
          revenue: row._sum.total ?? 0,
        })),
        monthlyRevenue: Array.from(monthlyMap.entries())
          .map(([month, value]) => ({ month, ...value }))
          .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime()),
      },
    };
  }

  async revenue(userId: string, restaurantId: string, filter = 'today', from?: string, to?: string) {
    await this.ensureOwner(userId, restaurantId);
    const s = await this.summary(userId, restaurantId, filter, from, to);
    return { success: true, message: 'Revenue', data: { revenue: (s as any).data.revenue } };
  }

  async topItems(userId: string, restaurantId: string, filter = 'today', from?: string, to?: string) {
    await this.ensureOwner(userId, restaurantId);
    const range = this.dateRange(filter, from, to);
    const items = await this.prisma.orderItem.groupBy({ by: ['name'], where: { order: { restaurantId, createdAt: range } }, _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 10 });
    return { success: true, message: 'Top items', data: items };
  }

  async customers(userId: string, restaurantId: string) {
    await this.ensureOwner(userId, restaurantId);
    const count = await this.prisma.order.groupBy({ by: ['userId'], where: { restaurantId } });
    return { success: true, message: 'Customers', data: { customerCount: count.length } };
  }

  async orderDetail(userId: string, restaurantId: string, orderId: string) {
    await this.ensureOwner(userId, restaurantId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        items: true,
        payments: true,
        restaurant: { select: { id: true, name: true, slug: true } },
        delivery: {
          include: {
            rider: { select: { id: true, userId: true, status: true, isVerified: true } },
            history: { orderBy: { createdAt: 'asc' } },
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return { success: true, message: 'Order', data: order };
  }

  async updateOrderStatus(userId: string, restaurantId: string, orderId: string, status: VendorStatus) {
    await this.ensureOwner(userId, restaurantId);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.restaurantId !== restaurantId) throw new ForbiddenException('Order does not belong to this restaurant');

    const allowedTransitions: Record<VendorStatus, VendorStatus[]> = {
      PENDING: [VendorStatus.ACCEPTED, VendorStatus.REJECTED],
      ACCEPTED: [VendorStatus.PREPARING],
      PREPARING: [VendorStatus.READY_FOR_PICKUP],
      READY_FOR_PICKUP: [],
      REJECTED: [],
      CANCELLED: [],
    };
    if (!allowedTransitions[order.vendorStatus]?.includes(status)) {
      throw new (require('@nestjs/common').BadRequestException)(
        `Vendor status ${order.vendorStatus} cannot change to ${status}`,
      );
    }

    if (status === VendorStatus.ACCEPTED) {
      const unpaidOnlinePayment = order.payments.find(
        (payment) => payment.method !== 'CASH' && payment.status !== 'SUCCESSFUL',
      );
      if (unpaidOnlinePayment) {
        throw new (require('@nestjs/common').BadRequestException)(
          'Online payment must be successful before the vendor accepts the order',
        );
      }
    }

    const orderStatusByVendorStatus: Partial<Record<VendorStatus, 'CONFIRMED' | 'CANCELLED' | 'PREPARING' | 'READY_FOR_PICKUP'>> = {
      ACCEPTED: 'CONFIRMED',
      REJECTED: 'CANCELLED',
      PREPARING: 'PREPARING',
      READY_FOR_PICKUP: 'READY_FOR_PICKUP',
    };
    const nextOrderStatus = orderStatusByVendorStatus[status];
    if (!nextOrderStatus) {
      throw new (require('@nestjs/common').BadRequestException)(`Unsupported vendor status ${status}`);
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          vendorStatus: status,
          status: nextOrderStatus,
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          items: true,
          payments: true,
          restaurant: { select: { id: true, name: true, slug: true } },
          delivery: {
            include: {
              rider: { select: { id: true, userId: true, status: true, isVerified: true } },
              history: { orderBy: { createdAt: 'asc' } },
            },
          },
        },
      });

      await tx.vendorStatusHistory.create({
        data: {
          orderId,
          status,
          note: status === VendorStatus.ACCEPTED
            ? 'Order accepted by vendor'
            : status === VendorStatus.REJECTED
              ? 'Order rejected by vendor'
              : `Vendor status changed to ${status}`,
          changedBy: userId,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: nextOrderStatus,
          note: `Vendor changed status to ${status}`,
          changedBy: userId,
        },
      });

      let assignedRider: { id: string; userId: string } | null = null;
      if (status === VendorStatus.ACCEPTED && order.orderType === 'DELIVERY') {
        assignedRider = await tx.rider.findFirst({
          where: {
            status: 'ONLINE',
            isVerified: true,
            deliveries: {
              none: {
                status: { in: ['ASSIGNED', 'ACCEPTED', 'ARRIVED_AT_RESTAURANT', 'PICKED_UP', 'OUT_FOR_DELIVERY'] },
              },
            },
          },
          select: { id: true, userId: true },
          orderBy: { updatedAt: 'asc' },
        });

        const deliveryStatus = assignedRider ? 'ASSIGNED' : 'UNASSIGNED';
        const delivery = await tx.delivery.create({
          data: {
            orderId,
            riderId: assignedRider?.id ?? null,
            status: deliveryStatus,
          },
        });
        await tx.deliveryStatusHistory.create({
          data: {
            deliveryId: delivery.id,
            status: deliveryStatus,
            changedBy: 'system',
          },
        });
      }

      return { updated, assignedRider };
    });

    const { updated, assignedRider } = result;

    // Emit real-time events
    const formatted = {
      id: updated.id,
      orderNumber: updated.orderNumber,
      status: updated.status,
      vendorStatus: updated.vendorStatus,
      orderType: updated.orderType,
      restaurant: { id: updated.restaurant.id, name: updated.restaurant.name, slug: updated.restaurant.slug },
      userId: updated.userId,
      user: updated.user,
      items: updated.items,
      payments: updated.payments,
      total: updated.total,
      totalPrice: updated.total,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      delivery: updated.delivery,
    };

    if (status === VendorStatus.ACCEPTED) {
      this.orderGateway.emitOrderAccepted(formatted);
      if (assignedRider) {
        this.orderGateway.emitDeliveryAssigned(assignedRider.userId, {
          orderId: updated.id,
          orderNumber: updated.orderNumber,
          deliveryStatus: 'ASSIGNED',
        });
      }
    } else if (status === VendorStatus.REJECTED) {
      this.orderGateway.emitOrderRejected(formatted);
    }
    // Also emit general status changed so dashboards update
    this.orderGateway.emitOrderStatusChanged(formatted);

    this.logger.log(`Order ${updated.orderNumber} vendor status ${status} by vendor ${userId}`);

    return { success: true, message: `Order ${status.toLowerCase()} successfully`, data: formatted };
  }
}
