import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CheckoutCalculationService } from './checkout-calculation.service';
import { PrismaService } from '@/database/prisma.service';
import { CartPricingService } from '@/cart/cart-pricing.service';
import { OperatingHoursService } from '@/restaurants/operating-hours/operating-hours.service';
import { CouponService } from '@/coupons/coupon.service';
import { OrderType } from '@/common/enums';

describe('CheckoutService', () => {
  let service: CheckoutService;
  let prismaService: {
    restaurant: { findUnique: jest.Mock };
    cart: { findUnique: jest.Mock };
    menuItem: { findMany: jest.Mock; findUnique: jest.Mock };
    deliveryZone: { findMany: jest.Mock };
    address: { findFirst: jest.Mock };
    coupon: { findUnique: jest.Mock };
    couponUsage: { count: jest.Mock; create: jest.Mock };
    order: { create: jest.Mock };
    cartItem: { create: jest.Mock; update: jest.Mock };
  };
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
    addressLine: '123 Main Street, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    phone: '+2348012345678',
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
  } as any;

  const pickupDto = {
    orderType: OrderType.PICKUP,
  } as any;

  beforeEach(async () => {
    Object.keys(configValues).forEach((key) => delete configValues[key]);
    Object.assign(configValues, defaultConfigValues);

    prismaService = {
      restaurant: { findUnique: jest.fn() },
      cart: { findUnique: jest.fn() },
      menuItem: { findMany: jest.fn(), findUnique: jest.fn() },
      deliveryZone: { findMany: jest.fn() },
      address: { findFirst: jest.fn() },
      coupon: { findUnique: jest.fn() },
      couponUsage: { count: jest.fn(), create: jest.fn() },
      order: { create: jest.fn() },
      cartItem: { create: jest.fn(), update: jest.fn() },
    };

    operatingHoursService = {
      getOpenState: jest.fn().mockResolvedValue({
        isOpen: true,
        hasOperatingHours: true,
      }),
    };

    couponService = {
      resolveCoupon: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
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

    service = module.get<CheckoutService>(CheckoutService);
  });

  describe('preview - success', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should calculate every fee server side and return a complete summary', async () => {
      const result = await service.preview('user-123', deliveryDto);

      expect(result.success).toBe(true);
      expect(result.data.isPreview).toBe(true);
      expect(result.data.orderType).toBe(OrderType.DELIVERY);
      expect(result.data.items).toHaveLength(1);
      expect(result.data.items[0].quantity).toBe(2);

      // subtotal 2 x 5000 = 10000
      expect(result.data.totals.subtotal).toBe(10000);
      // zone delivery fee
      expect(result.data.totals.deliveryFee).toBe(350);
      // 5% service fee
      expect(result.data.totals.serviceFee).toBe(500);
      // 2% platform fee
      expect(result.data.totals.platformFee).toBe(200);
      // 7.5% tax on the discounted subtotal
      expect(result.data.totals.tax).toBe(750);
      expect(result.data.totals.discount).toBe(0);
      expect(result.data.totals.total).toBe(11800);
      expect(result.data.totals.minimumOrder).toBe(500);
      expect(result.data.totals.meetsMinimumOrder).toBe(true);
    });

    it('should never trust a client submitted price', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem({ price: 5000 })]);

      const result = await service.preview('user-123', {
        ...deliveryDto,
        items: [{ menuItemId: 'item-123', quantity: 1, price: 1 }],
      } as any);

      expect(result.data.items[0].price).toBe(5000);
      expect(result.data.totals.subtotal).toBe(5000);
    });

    it('should not create an order during preview', async () => {
      await service.preview('user-123', deliveryDto);

      expect(prismaService.order.create).not.toHaveBeenCalled();
      expect(prismaService.couponUsage.create).not.toHaveBeenCalled();
      expect(prismaService.cartItem.create).not.toHaveBeenCalled();
      expect(prismaService.cartItem.update).not.toHaveBeenCalled();
    });

    it('should use the items supplied in the request when present', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem({ id: 'item-123' })]);

      const result = await service.preview('user-123', {
        ...deliveryDto,
        items: [{ menuItemId: 'item-123', quantity: 3 }],
      } as any);

      expect(result.data.items[0].quantity).toBe(3);
      expect(result.data.totals.subtotal).toBe(15000);
      expect(prismaService.cart.findUnique).not.toHaveBeenCalled();
    });

    it('should return zero delivery fee for a pickup order', async () => {
      const result = await service.preview('user-123', pickupDto);

      expect(result.data.totals.deliveryFee).toBe(0);
      expect(result.data.address).toBeNull();
      expect(result.data.totals.minimumOrder).toBe(1000);
    });

    it('should apply a coupon and reduce the total', async () => {
      couponService.resolveCoupon.mockResolvedValue({
        id: 'coupon-1',
        code: 'CHOP10',
        type: 'PERCENTAGE',
        value: 10,
        discount: 1000,
        description: '10% off',
      });

      const result = await service.preview('user-123', {
        ...deliveryDto,
        couponCode: 'chop10',
      } as any);

      expect(couponService.resolveCoupon).toHaveBeenCalledWith(
        'chop10',
        'rest-123',
        10000,
        'user-123',
        expect.any(Date)
      );
      expect(result.data.totals.discount).toBe(1000);
      // tax is applied to the discounted subtotal
      expect(result.data.totals.tax).toBe(675);
      // 10000 + 350 delivery + 500 service + 200 platform + 675 tax - 1000 discount
      expect(result.data.totals.total).toBe(10725);
      expect(result.data.coupon?.code).toBe('CHOP10');
    });

    it('should use a saved address when an address id is supplied', async () => {
      prismaService.address.findFirst.mockResolvedValue({
        id: 'addr-123',
        userId: 'user-123',
        recipientName: 'Saved Name',
        recipientPhone: '+2348099999999',
        addressLine: 'Saved Street',
        city: 'Lagos',
        state: 'Lagos',
        latitude: 6.4541,
        longitude: 3.4763,
        deletedAt: null,
      });

      const result = await service.preview('user-123', {
        orderType: OrderType.DELIVERY,
        address: { addressId: 'addr-123' },
      } as any);

      expect(result.data.address?.recipientName).toBe('Saved Name');
      expect(prismaService.address.findFirst).toHaveBeenCalledWith({
        where: { id: 'addr-123', userId: 'user-123', deletedAt: null },
      });
    });

    it('should estimate the ready time from the preparation time', async () => {
      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.estimatedReadyTime).toBeTruthy();
      expect(result.data.isScheduled).toBe(false);
      expect(result.data.scheduledTime).toBeNull();
    });

    it('should fall back to a default preparation time when it is not set', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ preparationTime: null })
      );

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.estimatedReadyTime).toBeTruthy();
    });

    it('should fall back to zero minimum order when the restaurant has none set', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant({ minimumOrder: null }));

      const result = await service.preview('user-123', pickupDto);

      expect(result.data.totals.minimumOrder).toBe(0);
      expect(result.data.totals.meetsMinimumOrder).toBe(true);
    });

    it('should fall back to zero fees when the restaurant has none set', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ deliveryFee: null, minimumOrder: null })
      );
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.deliveryFee).toBe(0);
      expect(result.data.totals.minimumOrder).toBe(0);
    });

    it('should fall back to a zero zone minimum order when the zone has none set', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone({ minimumOrder: null })]);

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.minimumOrder).toBe(0);
    });

    it('should use the default fee rates when the configuration is missing', async () => {
      delete configValues['app.serviceFeeRate'];
      delete configValues['app.platformFeeRate'];
      delete configValues['app.taxRate'];

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.serviceFee).toBe(500);
      expect(result.data.totals.platformFee).toBe(200);
      expect(result.data.totals.tax).toBe(750);
    });

    it('should use the default schedule window when the configuration is missing', async () => {
      delete configValues['app.minScheduledLeadMinutes'];
      delete configValues['app.maxScheduledAdvanceHours'];

      const scheduled = new Date(Date.now() + 3 * 3600 * 1000).toISOString();

      const result = await service.preview('user-123', {
        ...deliveryDto,
        scheduledTime: scheduled,
      } as any);

      expect(result.data.isScheduled).toBe(true);
    });

    it('should ignore a fee rate that is not a valid number', async () => {
      configValues['app.serviceFeeRate'] = NaN;
      configValues['app.platformFeeRate'] = NaN;
      configValues['app.taxRate'] = NaN;
      configValues['app.minScheduledLeadMinutes'] = NaN;
      configValues['app.maxScheduledAdvanceHours'] = NaN;

      const result = await service.preview('user-123', {
        ...deliveryDto,
        scheduledTime: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
      } as any);

      expect(result.data.totals.serviceFee).toBe(500);
      expect(result.data.totals.platformFee).toBe(200);
      expect(result.data.totals.tax).toBe(750);
      expect(result.data.isScheduled).toBe(true);
    });
  });

  describe('preview - restaurant availability', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw NotFoundException when the restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when the restaurant is not active', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ status: 'SUSPENDED' })
      );

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the restaurant is closed', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant({ isOpen: false }));

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when delivery is not offered for a delivery order', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ isDeliveryAvailable: false })
      );

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when pickup is not offered for a pickup order', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ isPickupAvailable: false })
      );

      await expect(service.preview('user-123', pickupDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('preview - operating hours', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw BadRequestException when the restaurant is closed at the order time', async () => {
      operatingHoursService.getOpenState.mockResolvedValue({
        isOpen: false,
        hasOperatingHours: true,
      });

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should check operating hours against the scheduled time', async () => {
      const scheduled = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();

      await service.preview('user-123', {
        ...deliveryDto,
        scheduledTime: scheduled,
      } as any);

      expect(operatingHoursService.getOpenState).toHaveBeenCalledWith(
        'rest-123',
        new Date(scheduled)
      );
    });

    it('should throw BadRequestException when the restaurant is closed at the scheduled time', async () => {
      operatingHoursService.getOpenState.mockResolvedValue({
        isOpen: false,
        hasOperatingHours: true,
      });

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
        } as any)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('preview - menu item and modifier availability', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw BadRequestException when a menu item is unavailable', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem({ status: 'UNAVAILABLE' })]);

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when a menu item no longer exists', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([]);

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(NotFoundException);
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

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the modifier selection limit is exceeded', async () => {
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
                  { id: 'mod-1', name: 'Thin', priceAdjustment: 0, isAvailable: true },
                  { id: 'mod-2', name: 'Thick', priceAdjustment: 500, isAvailable: true },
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
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1', 'mod-2'] }],
              modifiersTotal: 0,
              totalPrice: 5000,
            },
          ],
        })
      );

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('preview - delivery zone', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
    });

    it('should throw BadRequestException when the address is outside every delivery zone', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({ centerLatitude: 9.0765, centerLongitude: 7.3986 }),
      ]);

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when delivery coordinates are missing', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);

      await expect(
        service.preview('user-123', {
          orderType: OrderType.DELIVERY,
          address: {
            recipientName: 'John Doe',
            recipientPhone: '+2348012345678',
            addressLine: '123 Main Street',
            city: 'Lagos',
            state: 'Lagos',
          },
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should fall back to the restaurant fee when no zones are configured', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.deliveryFee).toBe(200);
      expect(result.data.totals.minimumOrder).toBe(1000);
    });

    it('should use the nearest matching zone', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({ id: 'zone-far', centerLatitude: 7.0, radiusKm: 10, deliveryFee: 900 }),
        mockZone({ id: 'zone-near', centerLatitude: 6.4541, radiusKm: 10, deliveryFee: 300 }),
      ]);

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.deliveryFee).toBe(300);
    });
  });

  describe('preview - minimum order', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone({ minimumOrder: 50000 })]);
    });

    it('should throw BadRequestException when the subtotal is below the minimum order', async () => {
      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should apply the zone minimum order rather than the restaurant minimum order', async () => {
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone({ minimumOrder: 5000 })]);

      const result = await service.preview('user-123', deliveryDto);

      expect(result.data.totals.minimumOrder).toBe(5000);
      expect(result.data.totals.meetsMinimumOrder).toBe(true);
    });
  });

  describe('preview - coupon', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should propagate a coupon validation failure', async () => {
      couponService.resolveCoupon.mockRejectedValue(
        new BadRequestException('This coupon has expired')
      );

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          couponCode: 'EXPIRED',
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should propagate a not found coupon failure', async () => {
      couponService.resolveCoupon.mockRejectedValue(new NotFoundException('Invalid coupon code'));

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          couponCode: 'NOPE',
        } as any)
      ).rejects.toThrow(NotFoundException);
    });

    it('should not resolve a coupon when no coupon code is supplied', async () => {
      const result = await service.preview('user-123', deliveryDto);

      expect(couponService.resolveCoupon).not.toHaveBeenCalled();
      expect(result.data.coupon).toBeNull();
      expect(result.data.totals.discount).toBe(0);
    });
  });

  describe('preview - scheduled orders', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw BadRequestException when the restaurant does not support scheduling', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(
        mockRestaurant({ allowsScheduling: false })
      );

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() + 3600 * 1000).toISOString(),
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the scheduled time is in the past', async () => {
      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() - 3600 * 1000).toISOString(),
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the scheduled time is too close to now', async () => {
      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the scheduled time is too far in the future', async () => {
      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString(),
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the scheduled time is not a valid date', async () => {
      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          scheduledTime: 'not-a-date',
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept a valid scheduled time and report it', async () => {
      const scheduled = new Date(Date.now() + 3 * 3600 * 1000).toISOString();

      const result = await service.preview('user-123', {
        ...deliveryDto,
        scheduledTime: scheduled,
      } as any);

      expect(result.data.isScheduled).toBe(true);
      expect(result.data.scheduledTime).toBe(new Date(scheduled).toISOString());
    });
  });

  describe('preview - address', () => {
    beforeEach(() => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw BadRequestException when a delivery order has no address', async () => {
      await expect(
        service.preview('user-123', { orderType: OrderType.DELIVERY } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the inline address is incomplete', async () => {
      await expect(
        service.preview('user-123', {
          orderType: OrderType.DELIVERY,
          address: { recipientName: 'John Doe' },
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when the saved address does not exist', async () => {
      prismaService.address.findFirst.mockResolvedValue(null);

      await expect(
        service.preview('user-123', {
          orderType: OrderType.DELIVERY,
          address: { addressId: 'addr-404' },
        } as any)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when the saved address has no coordinates', async () => {
      prismaService.address.findFirst.mockResolvedValue({
        id: 'addr-123',
        userId: 'user-123',
        recipientName: 'John Doe',
        recipientPhone: '+2348012345678',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
        latitude: null,
        longitude: null,
        deletedAt: null,
      });

      await expect(
        service.preview('user-123', {
          orderType: OrderType.DELIVERY,
          address: { addressId: 'addr-123' },
        } as any)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('preview - cart', () => {
    beforeEach(() => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([mockZone()]);
    });

    it('should throw BadRequestException when the cart is empty', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the cart has no items', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart({ items: [] }));

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when inline items span multiple restaurants', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({ id: 'item-123', restaurantId: 'rest-123' }),
        mockMenuItem({ id: 'item-456', restaurantId: 'other-rest' }),
      ]);

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          items: [
            { menuItemId: 'item-123', quantity: 1 },
            { menuItemId: 'item-456', quantity: 1 },
          ],
        } as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when no inline menu item exists', async () => {
      prismaService.menuItem.findMany.mockResolvedValue([]);

      await expect(
        service.preview('user-123', {
          ...deliveryDto,
          items: [{ menuItemId: 'item-404', quantity: 1 }],
        } as any)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when the cart has no restaurant', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart({ restaurantId: null }));

      await expect(service.preview('user-123', deliveryDto)).rejects.toThrow(BadRequestException);
    });
  });
});
