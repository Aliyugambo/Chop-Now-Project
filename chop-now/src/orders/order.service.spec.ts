import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { OrderService } from './order.service';
import { PrismaService } from '@/database/prisma.service';
import { CartPricingService } from '@/cart/cart-pricing.service';
import { OperatingHoursService } from '@/restaurants/operating-hours/operating-hours.service';
import { CouponService } from '@/coupons/coupon.service';
import { CheckoutCalculationService } from './checkout/checkout-calculation.service';
import { OrderType, PaymentMethod } from '@/common/enums';

describe('OrderService', () => {
  let service: OrderService;
  let calculationService: CheckoutCalculationService;
  let prismaService: any;
  let operatingHoursService: { getOpenState: jest.Mock };
  let couponService: { resolveCoupon: jest.Mock };

  const defaultConfigValues: Record<string, any> = {
    'app.serviceFeeRate': 0.05,
    'app.platformFeeRate': 0.02,
    'app.taxRate': 0.075,
    'app.minScheduledLeadMinutes': 30,
    'app.maxScheduledAdvanceHours': 72,
    'app.maxCartQuantityPerItem': 99,
  };

  const configValues: Record<string, any> = { ...defaultConfigValues };

  const mockRestaurant = (overrides: any = {}) => ({
    id: 'rest-123',
    name: 'Burger Palace',
    slug: 'burger-palace-lagos',
    logo: 'https://example.com/logo.png',
    phone: '+2348012345678',
    addressLine: '123 Main Street, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    preparationTime: 25,
    deliveryFee: 200,
    minimumOrder: 1000,
    isDeliveryAvailable: true,
    isPickupAvailable: true,
    allowsScheduling: true,
    isOpen: true,
    status: 'ACTIVE',
    ...overrides,
  });

  const mockMenuItem = (overrides: any = {}) => ({
    id: 'item-123',
    restaurantId: 'rest-123',
    name: 'Margherita Pizza',
    description: 'Classic Margherita with fresh basil',
    price: 5000,
    imageUrl: 'https://example.com/pizza.jpg',
    status: 'AVAILABLE',
    isAvailable: true,
    maxQuantity: 99,
    modifierGroups: [],
    ...overrides,
  });

  const mockCart = (overrides: any = {}) => ({
    id: 'cart-123',
    userId: 'user-123',
    restaurantId: 'rest-123',
    items: [
      {
        id: 'cart-item-123',
        cartId: 'cart-123',
        menuItemId: 'item-123',
        quantity: 2,
        selectedModifiers: null,
        modifiersTotal: 0,
        totalPrice: 10000,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    ...overrides,
  });

  const mockZone = (overrides: any = {}) => ({
    id: 'zone-1',
    restaurantId: 'rest-123',
    centerLatitude: 6.4541,
    centerLongitude: 3.4763,
    radiusKm: 10,
    deliveryFee: 350,
    minimumOrder: 500,
    isActive: true,
    ...overrides,
  });

  const mockOrderRecord = (overrides: any = {}) => ({
    id: 'order-123',
    orderNumber: 'CHP-20260930-000001',
    userId: 'user-123',
    restaurantId: 'rest-123',
    status: 'PENDING',
    orderType: 'DELIVERY',
    subtotal: 10000,
    deliveryFee: 350,
    serviceFee: 500,
    platformFee: 200,
    tax: 750,
    discount: 0,
    total: 11800,
    couponId: null,
    couponCode: null,
    customerNote: 'Ring the bell',
    isScheduled: false,
    scheduledTime: null,
    addressSnapshot: {
      recipientName: 'John Doe',
      recipientPhone: '+2348012345678',
      addressLine: '123 Main Street, Lekki Phase 1',
      city: 'Lagos',
      state: 'Lagos',
      latitude: 6.4541,
      longitude: 3.4763,
    },
    cancelledAt: null,
    cancellationReason: null,
    createdAt: new Date('2026-09-30T12:00:00.000Z'),
    updatedAt: new Date('2026-09-30T12:00:00.000Z'),
    restaurant: {
      id: 'rest-123',
      name: 'Burger Palace',
      slug: 'burger-palace-lagos',
      logo: 'https://example.com/logo.png',
      phone: '+2348012345678',
    },
    items: [
      {
        id: 'order-item-123',
        orderId: 'order-123',
        menuItemId: 'item-123',
        name: 'Margherita Pizza',
        description: 'Classic Margherita with fresh basil',
        imageUrl: 'https://example.com/pizza.jpg',
        unitPrice: 5000,
        quantity: 2,
        modifiersTotal: 0,
        totalPrice: 10000,
        modifiers: [],
      },
    ],
    statusHistory: [
      {
        id: 'status-123',
        orderId: 'order-123',
        status: 'PENDING',
        note: 'Order placed',
        changedBy: 'user-123',
        createdAt: new Date('2026-09-30T12:00:00.000Z'),
      },
    ],
    payments: [],
    ...overrides,
  });

  const deliveryDto = {
    orderType: OrderType.DELIVERY,
    address: {
      recipientName: 'John Doe',
      recipientPhone: '+2348012345678',
      addressLine: '123 Main Street, Lekki Phase 1',
      city: 'Lagos',
      state: 'Lagos',
      latitude: 6.4541,
      longitude: 3.4763,
    },
    customerNote: 'Ring the bell',
  } as any;

  const pickupDto = {
    orderType: OrderType.PICKUP,
    customerNote: 'Ring the bell',
  } as any;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-09-30T12:00:00.000Z'));

    Object.keys(configValues).forEach((key) => delete configValues[key]);
    Object.assign(configValues, defaultConfigValues);

    prismaService = {
      user: { findUnique: jest.fn() },
      restaurant: { findUnique: jest.fn() },
      cart: { findUnique: jest.fn() },
      cartItem: { deleteMany: jest.fn(), findMany: jest.fn() },
      menuItem: { findMany: jest.fn(), findUnique: jest.fn() },
      deliveryZone: { findMany: jest.fn() },
      address: { findFirst: jest.fn() },
      coupon: { findUnique: jest.fn(), update: jest.fn() },
      couponUsage: { count: jest.fn(), create: jest.fn(), delete: jest.fn(), findFirst: jest.fn() },
      order: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      orderItem: { create: jest.fn() },
      orderItemModifier: { create: jest.fn() },
      orderStatusHistory: { create: jest.fn() },
      payment: { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
      orderSequence: { upsert: jest.fn() },
      $transaction: jest.fn(),
    };

    operatingHoursService = {
      getOpenState: jest.fn().mockResolvedValue({
        isOpen: true,
        hasOperatingHours: true,
      }),
    };

    couponService = { resolveCoupon: jest.fn() };

    prismaService.$transaction.mockImplementation(async (callback: any) => callback(prismaService));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        CheckoutCalculationService,
        CartPricingService,
        { provide: PrismaService, useValue: prismaService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => configValues[key]),
          },
        },
        { provide: OperatingHoursService, useValue: operatingHoursService },
        { provide: CouponService, useValue: couponService },
      ],
    }).compile();

    service = module.get<OrderService>(OrderService);
    calculationService = module.get<CheckoutCalculationService>(CheckoutCalculationService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create - success', () => {
    beforeEach(() => {
      prismaService.user.findUnique.mockResolvedValue({
        id: 'user-123',
        status: 'ACTIVE',
        role: 'CUSTOMER',
      });
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
      prismaService.orderSequence.upsert.mockResolvedValue({
        id: 'seq-1',
        dateKey: '20260930',
        value: 1,
      });
      prismaService.order.create.mockResolvedValue({ id: 'order-123' });
      prismaService.orderItem.create.mockResolvedValue({ id: 'order-item-123' });
      prismaService.orderItemModifier.create.mockResolvedValue({});
      prismaService.orderStatusHistory.create.mockResolvedValue({});
      prismaService.payment.create.mockResolvedValue({});
      prismaService.couponUsage.create.mockResolvedValue({});
      prismaService.coupon.update.mockResolvedValue({});
      prismaService.cartItem.deleteMany.mockResolvedValue({ count: 1 });
      prismaService.order.findFirst.mockResolvedValue(mockOrderRecord());
    });

    it('should create an order with the server calculated total', async () => {
      const result = await service.create('user-123', deliveryDto);

      expect(result.success).toBe(true);
      expect(result.data.orderNumber).toBe('CHP-20260930-000001');
      expect(result.data.status).toBe('PENDING');
      expect(result.data.totals.subtotal).toBe(10000);
      expect(result.data.totals.deliveryFee).toBe(350);
      expect(result.data.totals.serviceFee).toBe(500);
      expect(result.data.totals.platformFee).toBe(200);
      expect(result.data.totals.tax).toBe(750);
      expect(result.data.totals.discount).toBe(0);
      expect(result.data.totals.total).toBe(11800);
    });

    it('should use a Prisma transaction for the whole creation', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should generate a unique human readable order number', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.orderSequence.upsert).toHaveBeenCalledWith({
        where: { dateKey: '20260930' },
        create: { dateKey: '20260930', value: 1 },
        update: { value: { increment: 1 } },
      });
      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ orderNumber: 'CHP-20260930-000001' }),
        })
      );
    });

    it('should pad the order number sequence to six digits', async () => {
      prismaService.orderSequence.upsert.mockResolvedValue({
        id: 'seq-1',
        dateKey: '20260930',
        value: 42,
      });

      await service.create('user-123', deliveryDto);

      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ orderNumber: 'CHP-20260930-000042' }),
        })
      );
    });

    it('should never accept a total supplied by the client', async () => {
      await service.create('user-123', {
        ...deliveryDto,
        total: 1,
        subtotal: 1,
      } as any);

      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            total: 11800,
            subtotal: 10000,
          }),
        })
      );
    });

    it('should create the order items', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.orderItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          orderId: 'order-123',
          menuItemId: 'item-123',
          name: 'Margherita Pizza',
          unitPrice: 5000,
          quantity: 2,
          modifiersTotal: 0,
          totalPrice: 10000,
        }),
      });
    });

    it('should create the modifier snapshots', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: {
                id: 'group-1',
                name: 'Crust Size',
                selectionMode: 'SINGLE',
                minSelections: 0,
                maxSelections: 1,
                isRequired: false,
                isAvailable: true,
                modifiers: [
                  {
                    id: 'mod-2',
                    name: 'Thick',
                    description: 'Thick crust',
                    priceAdjustment: 500,
                    isAvailable: true,
                    displayOrder: 1,
                    imageUrl: null,
                    modifierGroupId: 'group-1',
                  },
                ],
              },
            },
          ],
        }),
      ]);
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          items: [
            {
              id: 'cart-item-123',
              menuItemId: 'item-123',
              quantity: 1,
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
              modifiersTotal: 500,
              totalPrice: 5500,
            },
          ],
        })
      );

      await service.create('user-123', deliveryDto);

      expect(prismaService.orderItemModifier.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          orderItemId: 'order-item-123',
          modifierGroupId: 'group-1',
          modifierGroupName: 'Crust Size',
          modifierId: 'mod-2',
          modifierName: 'Thick',
          priceAdjustment: 500,
        }),
      });
    });

    it('should create the delivery address snapshot', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            addressSnapshot: expect.objectContaining({
              recipientName: 'John Doe',
              addressLine: '123 Main Street, Lekki Phase 1',
              city: 'Lagos',
              latitude: 6.4541,
            }),
          }),
        })
      );
    });

    it('should create the initial order status history', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.orderStatusHistory.create).toHaveBeenCalledWith({
        data: {
          orderId: 'order-123',
          status: 'PENDING',
          note: 'Order placed',
          changedBy: 'user-123',
        },
      });
    });

    it('should create a payment record for an online payment method', async () => {
      await service.create('user-123', {
        ...deliveryDto,
        paymentMethod: PaymentMethod.CARD,
      });

      expect(prismaService.payment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          orderId: 'order-123',
          amount: 11800,
          currency: 'NGN',
          method: 'CARD',
          status: 'PENDING',
        }),
      });
    });

    it('should not create a payment record for cash on delivery', async () => {
      await service.create('user-123', {
        ...deliveryDto,
        paymentMethod: PaymentMethod.CASH,
      });

      expect(prismaService.payment.create).not.toHaveBeenCalled();
    });

    it('should record the coupon usage and increment the usage count', async () => {
      couponService.resolveCoupon.mockResolvedValue({
        id: 'coupon-1',
        code: 'CHOP10',
        type: 'PERCENTAGE',
        value: 10,
        discount: 1000,
        description: '10% off',
      });

      await service.create('user-123', {
        ...deliveryDto,
        couponCode: 'CHOP10',
      });

      expect(prismaService.couponUsage.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          couponId: 'coupon-1',
          userId: 'user-123',
          orderId: 'order-123',
          amount: 1000,
        }),
      });
      expect(prismaService.coupon.update).toHaveBeenCalledWith({
        where: { id: 'coupon-1' },
        data: { usageCount: { increment: 1 } },
      });
    });

    it('should clear the customer cart once the order is created', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { cartId: 'cart-123' },
      });
    });

    it('should not clear the cart when the order was created from inline items', async () => {
      await service.create('user-123', {
        ...deliveryDto,
        items: [{ menuItemId: 'item-123', quantity: 1 }],
      });

      expect(prismaService.cartItem.deleteMany).not.toHaveBeenCalled();
    });

    it('should store the customer note and the order type', async () => {
      await service.create('user-123', deliveryDto);

      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            orderType: 'DELIVERY',
            customerNote: 'Ring the bell',
            userId: 'user-123',
            restaurantId: 'rest-123',
            status: 'PENDING',
          }),
        })
      );
    });

    it('should store the scheduled time for a scheduled order', async () => {
      const scheduled = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();

      await service.create('user-123', {
        ...deliveryDto,
        scheduledTime: scheduled,
      });

      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            isScheduled: true,
            scheduledTime: new Date(scheduled),
          }),
        })
      );
    });

    it('should create a pickup order without a delivery fee', async () => {
      prismaService.order.findFirst.mockResolvedValue(
        mockOrderRecord({
          orderType: 'PICKUP',
          deliveryFee: 0,
          addressSnapshot: null,
        })
      );

      const result = await service.create('user-123', pickupDto);

      expect(result.data.totals.deliveryFee).toBe(0);
      expect(prismaService.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ orderType: 'PICKUP' }),
        })
      );
    });
  });

  describe('create - validation', () => {
    beforeEach(() => {
      prismaService.user.findUnique.mockResolvedValue({
        id: 'user-123',
        status: 'ACTIVE',
        role: 'CUSTOMER',
      });
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
      prismaService.orderSequence.upsert.mockResolvedValue({
        id: 'seq-1',
        dateKey: '20260930',
        value: 1,
      });
      prismaService.order.create.mockResolvedValue({ id: 'order-123' });
      prismaService.orderItem.create.mockResolvedValue({ id: 'order-item-123' });
      prismaService.order.findFirst.mockResolvedValue(mockOrderRecord());
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      prismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when the account is not active', async () => {
      prismaService.user.findUnique.mockResolvedValue({
        id: 'user-123',
        status: 'SUSPENDED',
        role: 'CUSTOMER',
      });

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when the restaurant is not active', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ status: 'SUSPENDED' })
      );

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the restaurant is closed', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant({ isOpen: false }));

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the cart is empty', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a menu item is unavailable', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem({ status: 'UNAVAILABLE' })]);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a modifier is unavailable', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: {
                id: 'group-1',
                name: 'Crust Size',
                selectionMode: 'SINGLE',
                minSelections: 0,
                maxSelections: 1,
                isRequired: false,
                isAvailable: true,
                modifiers: [
                  {
                    id: 'mod-1',
                    name: 'Thin',
                    priceAdjustment: 0,
                    isAvailable: false,
                  },
                ],
              },
            },
          ],
        }),
      ]);
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          items: [
            {
              id: 'cart-item-123',
              menuItemId: 'item-123',
              quantity: 1,
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1'] }],
              modifiersTotal: 0,
              totalPrice: 5000,
            },
          ],
        })
      );

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the address is outside every delivery zone', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({ centerLatitude: 9.0765, centerLongitude: 7.3986 }),
      ]);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the minimum order is not met', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone({ minimumOrder: 50000 })]);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the coupon is invalid', async () => {
      couponService.resolveCoupon.mockRejectedValue(
        new BadRequestException('This coupon has expired')
      );

      await expect(
        service.create('user-123', { ...deliveryDto, couponCode: 'EXPIRED' })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the scheduled time is not supported', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ allowsScheduling: false })
      );

      await expect(
        service.create('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() + 3600 * 1000).toISOString(),
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a delivery order has no address', async () => {
      await expect(service.create('user-123', { orderType: OrderType.DELIVERY })).rejects.toThrow(
        BadRequestException
      );
    });

    it('should not create an order when a validation fails', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      await expect(service.create('user-123', deliveryDto)).rejects.toThrow();

      expect(prismaService.order.create).not.toHaveBeenCalled();
      expect(prismaService.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      prismaService.order.findMany.mockResolvedValue([mockOrderRecord()]);
      prismaService.order.count.mockResolvedValue(1);
    });

    it('should only return the orders of the authenticated customer', async () => {
      const result = await service.findAll('user-123', {});

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123' },
        })
      );
      expect(result.data).toHaveLength(1);
      expect(result.meta).toEqual({
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      });
    });

    it('should paginate the results', async () => {
      await service.findAll('user-123', { page: 3, limit: 5 });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 10,
          take: 5,
        })
      );
    });

    it('should filter by status', async () => {
      await service.findAll('user-123', { status: 'DELIVERED' as any });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123', status: 'DELIVERED' },
        })
      );
    });

    it('should filter by order type', async () => {
      await service.findAll('user-123', { orderType: OrderType.PICKUP });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123', orderType: 'PICKUP' },
        })
      );
    });

    it('should filter by restaurant', async () => {
      await service.findAll('user-123', { restaurantId: 'rest-123' });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123', restaurantId: 'rest-123' },
        })
      );
    });

    it('should filter by date range', async () => {
      await service.findAll('user-123', {
        from: '2026-09-01T00:00:00.000Z',
        to: '2026-09-30T23:59:59.000Z',
      });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-123',
            createdAt: {
              gte: new Date('2026-09-01T00:00:00.000Z'),
              lte: new Date('2026-09-30T23:59:59.000Z'),
            },
          },
        })
      );
    });

    it('should throw BadRequestException when a date filter is invalid', async () => {
      await expect(service.findAll('user-123', { from: 'not-a-date' })).rejects.toThrow(
        BadRequestException
      );
    });

    it('should search by order number', async () => {
      await service.findAll('user-123', { search: 'chp-20260930' });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-123',
            orderNumber: {
              contains: 'CHP-20260930',
              mode: 'insensitive',
            },
          },
        })
      );
    });

    it('should sort by the requested field', async () => {
      await service.findAll('user-123', { sort: 'createdAt_asc' });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { createdAt: 'asc' } })
      );
    });

    it('should default to the newest orders first', async () => {
      await service.findAll('user-123', {});

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { createdAt: 'desc' } })
      );
    });

    it('should sort by the highest total first', async () => {
      await service.findAll('user-123', { sort: 'total' });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { total: 'desc' } })
      );
    });

    it('should sort by the lowest total first', async () => {
      await service.findAll('user-123', { sort: 'total_asc' });

      expect(prismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { total: 'asc' } })
      );
    });

    it('should throw BadRequestException when the end date filter is invalid', async () => {
      await expect(service.findAll('user-123', { to: 'not-a-date' })).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('findOne', () => {
    it('should return the order of the customer', async () => {
      prismaService.order.findFirst.mockResolvedValue(mockOrderRecord());

      const result = await service.findOne('user-123', 'order-123');

      expect(result.success).toBe(true);
      expect(result.data.orderNumber).toBe('CHP-20260930-000001');
      expect(result.data.items).toHaveLength(1);
      expect(result.data.statusHistory).toHaveLength(1);
    });

    it('should scope the lookup to the customer', async () => {
      prismaService.order.findFirst.mockResolvedValue(mockOrderRecord());

      await service.findOne('user-123', 'order-123');

      expect(prismaService.order.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [{ id: 'order-123' }, { orderNumber: 'order-123' }],
            userId: 'user-123',
          },
        })
      );
    });

    it('should throw NotFoundException when the order does not exist', async () => {
      prismaService.order.findFirst.mockResolvedValue(null);

      await expect(service.findOne('user-123', 'nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should not return an order that belongs to another customer', async () => {
      prismaService.order.findFirst.mockResolvedValue(null);

      await expect(service.findOne('user-123', 'order-123')).rejects.toThrow(NotFoundException);
    });
  });

  describe('cancel', () => {
    beforeEach(() => {
      prismaService.order.findUnique.mockResolvedValue(mockOrderRecord({ status: 'PENDING' }));
      prismaService.order.update.mockResolvedValue({});
      prismaService.orderStatusHistory.create.mockResolvedValue({});
      prismaService.couponUsage.findFirst.mockResolvedValue(null);
      prismaService.payment.findMany.mockResolvedValue([]);
      prismaService.order.findFirst.mockResolvedValue(mockOrderRecord({ status: 'CANCELLED' }));
    });

    it('should cancel a pending order', async () => {
      const result = await service.cancel('user-123', 'order-123', {
        reason: 'Changed my mind',
      });

      expect(result.success).toBe(true);
      expect(prismaService.order.update).toHaveBeenCalledWith({
        where: { id: 'order-123' },
        data: expect.objectContaining({
          status: 'CANCELLED',
          cancellationReason: 'Changed my mind',
        }),
      });
    });

    it('should record the cancellation in the status history', async () => {
      await service.cancel('user-123', 'order-123', { reason: 'Changed my mind' });

      expect(prismaService.orderStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          orderId: 'order-123',
          status: 'CANCELLED',
          changedBy: 'user-123',
        }),
      });
    });

    it('should release the coupon and decrement the usage count', async () => {
      prismaService.couponUsage.findFirst.mockResolvedValue({
        id: 'usage-1',
        couponId: 'coupon-1',
      });
      prismaService.couponUsage.delete.mockResolvedValue({});
      prismaService.coupon.update.mockResolvedValue({});

      await service.cancel('user-123', 'order-123', {});

      expect(prismaService.couponUsage.delete).toHaveBeenCalledWith({
        where: { id: 'usage-1' },
      });
      expect(prismaService.coupon.update).toHaveBeenCalledWith({
        where: { id: 'coupon-1' },
        data: { usageCount: { decrement: 1 } },
      });
    });

    it('should refund a completed payment', async () => {
      prismaService.payment.findMany.mockResolvedValue([
        { id: 'payment-1', orderId: 'order-123', status: 'SUCCESSFUL' },
      ]);
      prismaService.payment.update.mockResolvedValue({});

      await service.cancel('user-123', 'order-123', {});

      expect(prismaService.payment.update).toHaveBeenCalledWith({
        where: { id: 'payment-1' },
        data: { status: 'REFUNDED' },
      });
    });

    it('should use a transaction for the cancellation', async () => {
      await service.cancel('user-123', 'order-123', {});

      expect(prismaService.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException when the order can no longer be cancelled', async () => {
      prismaService.order.findUnique.mockResolvedValue(mockOrderRecord({ status: 'DELIVERED' }));

      await expect(service.cancel('user-123', 'order-123', {})).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw NotFoundException when the order does not exist', async () => {
      prismaService.order.findUnique.mockResolvedValue(null);

      await expect(service.cancel('user-123', 'nonexistent', {})).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException when the order belongs to another customer', async () => {
      prismaService.order.findUnique.mockResolvedValue(mockOrderRecord({ userId: 'other-user' }));

      await expect(service.cancel('user-123', 'order-123', {})).rejects.toThrow(ForbiddenException);
    });
  });

  describe('edge cases', () => {
    beforeEach(() => {
      prismaService.user.findUnique.mockResolvedValue({
        id: 'user-123',
        status: 'ACTIVE',
        role: 'CUSTOMER',
      });
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
      prismaService.orderSequence.upsert.mockResolvedValue({
        id: 'seq-1',
        dateKey: '20260930',
        value: 1,
      });
      prismaService.order.create.mockResolvedValue({ id: 'order-123' });
      prismaService.orderItem.create.mockResolvedValue({ id: 'order-item-123' });
    });

    it('should tolerate an order record without modifiers or payments', async () => {
      prismaService.order.findFirst.mockResolvedValue({
        ...mockOrderRecord(),
        items: [
          {
            id: 'order-item-123',
            menuItemId: 'item-123',
            name: 'Margherita Pizza',
            description: null,
            imageUrl: null,
            unitPrice: 5000,
            quantity: 1,
            modifiersTotal: 0,
            totalPrice: 5000,
          },
        ],
        payments: undefined,
      });

      const result = await service.create('user-123', deliveryDto);

      expect(result.data.items[0].modifiers).toEqual([]);
      expect(result.data.payments).toEqual([]);
    });

    it('should return a null payload when the created order cannot be read back', async () => {
      prismaService.order.findFirst.mockResolvedValue(null);

      const result = await service.create('user-123', deliveryDto);

      expect(result.data).toBeNull();
    });

    it('should default the evaluation time to now when it is not supplied', async () => {
      const calculation = await calculationService.calculate('user-123', deliveryDto);

      expect(calculation.total).toBe(11800);
    });
  });
});
