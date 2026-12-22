import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { Prisma, OrderStatus, OrderType, PaymentMethod, VendorStatus } from '@prisma/client';
import { CheckoutCalculationService } from './checkout/checkout-calculation.service';
import { CreateOrderDto, OrderListQueryDto, CancelOrderDto } from './dto';
import { OrderGateway } from './order.gateway';

const CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PREPARING,
];

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly calculationService: CheckoutCalculationService,
    private readonly orderGateway: OrderGateway,
  ) {}

  /**
   * Creates an order from the customer cart (or from inline items).
   *
   * The final total is always recalculated from the database: a total sent by
   * the client is never trusted. All writes happen inside a single Prisma
   * transaction so a partially created order can never be persisted.
   */
  async create(userId: string, dto: CreateOrderDto) {
    const now = new Date();

    await this.validateCustomer(userId);

    const calculation = await this.calculationService.calculate(userId, dto, now);

    const paymentMethod = dto.paymentMethod ?? PaymentMethod.CASH;

    const orderId = await this.prismaService.$transaction(async (tx) => {
      const orderNumber = await this.nextOrderNumber(tx, now);

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          restaurantId: calculation.restaurant.id,
          status: OrderStatus.PENDING,
          orderType: dto.orderType,
          subtotal: calculation.subtotal,
          deliveryFee: calculation.deliveryFee,
          serviceFee: calculation.serviceFee,
          platformFee: calculation.platformFee,
          tax: calculation.tax,
          discount: calculation.discount,
          total: calculation.total,
          couponId: calculation.coupon?.id ?? null,
          couponCode: calculation.coupon?.code ?? null,
          customerNote: dto.customerNote ?? null,
          isScheduled: calculation.isScheduled,
          scheduledTime: calculation.scheduledAt,
          addressSnapshot: calculation.address
            ? (calculation.address as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });

      for (const item of calculation.items) {
        const orderItem = await tx.orderItem.create({
          data: {
            orderId: order.id,
            menuItemId: item.menuItemId,
            name: item.name,
            description: item.description,
            imageUrl: item.imageUrl,
            unitPrice: item.price,
            quantity: item.quantity,
            modifiersTotal: item.modifiersTotal,
            totalPrice: item.totalPrice,
          },
        });

        for (const group of item.selectedModifiers ?? []) {
          for (const modifier of group.modifiers ?? []) {
            await tx.orderItemModifier.create({
              data: {
                orderItemId: orderItem.id,
                modifierGroupId: group.modifierGroupId,
                modifierGroupName: group.name,
                modifierId: modifier.id,
                modifierName: modifier.name,
                priceAdjustment: modifier.priceAdjustment,
              },
            });
          }
        }
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: OrderStatus.PENDING,
          note: 'Order placed',
          changedBy: userId,
        },
      });

      if (paymentMethod !== PaymentMethod.CASH) {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: calculation.total,
            currency: 'NGN',
            method: paymentMethod,
            status: 'PENDING',
          },
        });
      }

      if (calculation.coupon) {
        await tx.couponUsage.create({
          data: {
            couponId: calculation.coupon.id,
            userId,
            orderId: order.id,
            amount: calculation.discount,
          },
        });

        await tx.coupon.update({
          where: { id: calculation.coupon.id },
          data: { usageCount: { increment: 1 } },
        });
      }

      if (calculation.usesPersistedCart && calculation.cartId) {
        await tx.cartItem.deleteMany({
          where: { cartId: calculation.cartId },
        });
      }

      return order.id;
    });

    const order = await this.findOrderRecord(orderId);

    if (!order) {
      throw new NotFoundException('Order not found after creation');
    }

    this.logger.log(
      `Order ${order.orderNumber} created for user ${userId} (total ${calculation.total})`
    );

    // Emit real-time event to vendor and admins
    this.orderGateway.emitOrderCreated(order.restaurantId, this.formatOrder(order));

    return {
      success: true,
      message: 'Order created successfully',
      data: this.formatOrder(order),
    };
  }

  async findAll(userId: string, query: OrderListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Record<string, any> = { userId };

    if (query.status) {
      where.status = query.status;
    }

    if (query.orderType) {
      where.orderType = query.orderType;
    }

    if (query.restaurantId) {
      where.restaurantId = query.restaurantId;
    }

    if (query.from || query.to) {
      where.createdAt = {};

      if (query.from) {
        const from = new Date(query.from);
        if (Number.isNaN(from.getTime())) {
          throw new BadRequestException('Invalid "from" date');
        }
        where.createdAt.gte = from;
      }

      if (query.to) {
        const to = new Date(query.to);
        if (Number.isNaN(to.getTime())) {
          throw new BadRequestException('Invalid "to" date');
        }
        where.createdAt.lte = to;
      }
    }

    if (query.search) {
      where.orderNumber = {
        contains: query.search.trim().toUpperCase(),
        mode: 'insensitive',
      };
    }

    const [orders, total] = await Promise.all([
      this.prismaService.order.findMany({
        where,
        include: this.orderInclude(),
        orderBy: this.orderBy(query.sort),
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prismaService.order.count({ where }),
    ]);

    return {
      success: true,
      message: 'Orders retrieved successfully',
      data: orders.map((order: any) => this.formatOrder(order)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string, id: string) {
    const order = await this.findOrderRecord(id, userId);

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      success: true,
      message: 'Order retrieved successfully',
      data: this.formatOrder(order),
    };
  }

  async cancel(userId: string, id: string, dto: CancelOrderDto) {
    const order = await this.prismaService.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('You do not have access to this order');
    }

    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      throw new BadRequestException(
        `An order with status ${order.status} can no longer be cancelled`
      );
    }

    const now = new Date();

    await this.prismaService.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: {
          status: OrderStatus.CANCELLED,
          vendorStatus: VendorStatus.CANCELLED,
          cancelledAt: now,
          cancellationReason: dto.reason ?? null,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          status: OrderStatus.CANCELLED,
          note: dto.reason ? `Order cancelled: ${dto.reason}` : 'Order cancelled',
          changedBy: userId,
        },
      });

      await tx.vendorStatusHistory.create({
        data: {
          orderId: id,
          status: VendorStatus.CANCELLED,
          note: dto.reason ? `Order cancelled: ${dto.reason}` : 'Order cancelled by customer',
          changedBy: userId,
        },
      });

      const couponUsage = await tx.couponUsage.findFirst({
        where: { orderId: id },
      });

      if (couponUsage) {
        await tx.couponUsage.delete({ where: { id: couponUsage.id } });

        await tx.coupon.update({
          where: { id: couponUsage.couponId },
          data: { usageCount: { decrement: 1 } },
        });
      }

      const payments = await tx.payment.findMany({
        where: { orderId: id, status: 'SUCCESSFUL' },
      });

      for (const payment of payments) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'REFUNDED' },
        });
      }
    });

    const updated = await this.findOrderRecord(id);

    this.logger.log(`Order ${order.orderNumber} cancelled by user ${userId}`);

    // Emit real-time event to customer, vendor, and admins
    this.orderGateway.emitOrderCancelled(this.formatOrder(updated));

    return {
      success: true,
      message: 'Order cancelled successfully',
      data: this.formatOrder(updated),
    };
  }

  /**
   * Returns the next human readable order number for the given day.
   * The sequence is incremented atomically inside the transaction.
   */
  private async nextOrderNumber(tx: any, date: Date): Promise<string> {
    const dateKey = this.toDateKey(date);

    const sequence = await tx.orderSequence.upsert({
      where: { dateKey },
      create: { dateKey, value: 1 },
      update: { value: { increment: 1 } },
    });

    return `CHP-${dateKey}-${String(sequence.value).padStart(6, '0')}`;
  }

  private toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  private async validateCustomer(userId: string) {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, role: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException('Your account is not active and cannot place orders');
    }
  }

  private async findOrderRecord(id: string, userId?: string) {
    return this.prismaService.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
        ...(userId ? { userId } : {}),
      },
      include: this.orderInclude(),
    });
  }

  private orderInclude(): Prisma.OrderInclude {
    return {
      restaurant: {
        select: { id: true, name: true, slug: true, logo: true, phone: true },
      },
      items: {
        orderBy: { createdAt: 'asc' },
        include: { modifiers: true },
      },
      statusHistory: {
        orderBy: { createdAt: 'asc' },
      },
      vendorStatusHistory: {
        orderBy: { createdAt: 'asc' },
      },
      payments: {
        orderBy: { createdAt: 'asc' },
      },
      delivery: {
        include: {
          rider: {
            select: { id: true, userId: true, status: true, isVerified: true },
          },
          history: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    };
  }

  private orderBy(sort?: string): Record<string, any> {
    switch (sort) {
      case 'createdAt_asc':
        return { createdAt: 'asc' };
      case 'total':
        return { total: 'desc' };
      case 'total_asc':
        return { total: 'asc' };
      default:
        return { createdAt: 'desc' };
    }
  }

  private formatOrder(order: any): any {
    if (!order) {
      return null;
    }

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      vendorStatus: order.vendorStatus,
      orderType: order.orderType,
      restaurant: order.restaurant
        ? {
            id: order.restaurant.id,
            name: order.restaurant.name,
            slug: order.restaurant.slug,
            logo: order.restaurant.logo,
            phone: order.restaurant.phone,
          }
        : null,
      items: (order.items ?? []).map((item: any) => ({
        id: item.id,
        menuItemId: item.menuItemId,
        name: item.name,
        description: item.description,
        imageUrl: item.imageUrl,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        modifiersTotal: item.modifiersTotal,
        totalPrice: item.totalPrice,
        modifiers: (item.modifiers ?? []).map((modifier: any) => ({
          modifierGroupId: modifier.modifierGroupId,
          modifierGroupName: modifier.modifierGroupName,
          modifierId: modifier.modifierId,
          modifierName: modifier.modifierName,
          priceAdjustment: modifier.priceAdjustment,
        })),
      })),
      totals: {
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        serviceFee: order.serviceFee,
        platformFee: order.platformFee,
        tax: order.tax,
        discount: order.discount,
        total: order.total,
      },
      address: order.addressSnapshot ?? null,
      couponCode: order.couponCode,
      customerNote: order.customerNote,
      isScheduled: order.isScheduled,
      scheduledTime: order.scheduledTime,
      statusHistory: (order.statusHistory ?? []).map((entry: any) => ({
        id: entry.id,
        status: entry.status,
        note: entry.note,
        changedBy: entry.changedBy,
        createdAt: entry.createdAt,
      })),
      vendorStatusHistory: (order.vendorStatusHistory ?? []).map((entry: any) => ({
        id: entry.id,
        status: entry.status,
        note: entry.note,
        changedBy: entry.changedBy,
        createdAt: entry.createdAt,
      })),
      payments: (order.payments ?? []).map((payment: any) => ({
        id: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.method,
        status: payment.status,
        reference: payment.reference,
        paidAt: payment.paidAt,
      })),
      delivery: order.delivery
        ? {
            id: order.delivery.id,
            status: order.delivery.status,
            rider: order.delivery.rider,
            history: (order.delivery.history ?? []).map((entry: any) => ({
              id: entry.id,
              status: entry.status,
              note: entry.note,
              changedBy: entry.changedBy,
              createdAt: entry.createdAt,
            })),
          }
        : null,
      cancelledAt: order.cancelledAt,
      cancellationReason: order.cancellationReason,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
