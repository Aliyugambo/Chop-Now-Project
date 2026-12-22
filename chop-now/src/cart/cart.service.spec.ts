import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { CartService } from './cart.service';
import { CartPricingService } from './cart-pricing.service';
import { PrismaService } from '../database/prisma.service';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('CartService', () => {
  let service: CartService;
  let prismaService: {
    cart: {
      findUnique: jest.Mock;
      create: jest.Mock;
      delete: jest.Mock;
    };
    cartItem: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    menuItem: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
    };
    modifierGroup: {
      findMany: jest.Mock;
    };
    address: {
      findFirst: jest.Mock;
    };
    deliveryZone: {
      findMany: jest.Mock;
    };
  };

  const mockRestaurant = (overrides: any = {}) => ({
    id: 'rest-123',
    name: 'Burger Palace',
    deliveryFee: 200,
    minimumOrder: 1000,
    isDeliveryAvailable: true,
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
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const mockCartItem = (overrides: any = {}) => ({
    id: 'cart-item-123',
    cartId: 'cart-123',
    menuItemId: 'item-123',
    quantity: 2,
    priceSnapshot: 5000,
    selectedModifiers: null,
    modifiersTotal: 0,
    totalPrice: 10000,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  const mockModifierGroup = (overrides: any = {}) => ({
    id: 'group-1',
    restaurantId: 'rest-123',
    name: 'Crust Size',
    selectionMode: 'SINGLE',
    minSelections: 0,
    maxSelections: 1,
    isRequired: false,
    isAvailable: true,
    displayOrder: 0,
    modifiers: [
      {
        id: 'mod-1',
        modifierGroupId: 'group-1',
        name: 'Thin',
        description: 'Thin crust',
        priceAdjustment: 0,
        imageUrl: null,
        isAvailable: true,
        displayOrder: 0,
      },
      {
        id: 'mod-2',
        modifierGroupId: 'group-1',
        name: 'Thick',
        description: 'Thick crust',
        priceAdjustment: 500,
        imageUrl: null,
        isAvailable: true,
        displayOrder: 1,
      },
    ],
    ...overrides,
  });

  const defaultConfigValues: Record<string, any> = {
    'app.serviceFeeRate': 0.05,
    'app.maxCartQuantityPerItem': 99,
  };

  const configValues: Record<string, any> = { ...defaultConfigValues };

  beforeEach(async () => {
    Object.keys(configValues).forEach((key) => delete configValues[key]);
    Object.assign(configValues, defaultConfigValues);

    prismaService = {
      cart: {
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      cartItem: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      menuItem: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      modifierGroup: {
        findMany: jest.fn(),
      },
      address: {
        findFirst: jest.fn(),
      },
      deliveryZone: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        CartPricingService,
        { provide: PrismaService, useValue: prismaService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => configValues[key]),
          },
        },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
  });

  describe('getCart', () => {
    it('should return an empty cart when the user has no cart', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      const result = await service.getCart('user-123');

      expect(result.success).toBe(true);
      expect(result.data.items).toHaveLength(0);
      expect(result.data.totals.subtotal).toBe(0);
      expect(result.data.totals.total).toBe(0);
    });

    it('should return cart items with quantities, modifiers and totals', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [
            mockCartItem({
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
              modifiersTotal: 500,
              totalPrice: 11000,
            }),
          ],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.modifierGroup.findMany.mockResolvedValue([mockModifierGroup()]);

      const result = await service.getCart('user-123');

      expect(result.success).toBe(true);
      expect(result.data.items).toHaveLength(1);
      expect(result.data.items[0].quantity).toBe(2);
      expect(result.data.items[0].modifiersTotal).toBe(500);
      expect(result.data.items[0].totalPrice).toBe(11000);
      expect(result.data.items[0].selectedModifiers[0].name).toBe('Crust Size');
      expect(result.data.items[0].selectedModifiers[0].modifiers[0].name).toBe('Thick');
      expect(result.data.totals.subtotal).toBe(11000);
      expect(result.data.totals.deliveryFee).toBe(200);
      expect(result.data.totals.serviceFee).toBe(550);
      expect(result.data.totals.discount).toBe(0);
      expect(result.data.totals.total).toBe(11750);
      expect(result.data.restaurant?.name).toBe('Burger Palace');
    });

    it('should flag items that are no longer available', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem()],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({ status: 'UNAVAILABLE', isAvailable: false }),
      ]);
      prismaService.modifierGroup.findMany.mockResolvedValue([]);

      const result = await service.getCart('user-123');

      expect(result.data.items[0].unavailable).toBe(true);
      expect(result.data.totals.subtotal).toBe(0);
    });

    it('should exclude unavailable items from the subtotal but keep them listed', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [
            mockCartItem({ id: 'cart-item-1', totalPrice: 10000 }),
            mockCartItem({ id: 'cart-item-2', menuItemId: 'item-456', totalPrice: 5000 }),
          ],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({ id: 'item-123' }),
        mockMenuItem({ id: 'item-456', isAvailable: false }),
      ]);
      prismaService.modifierGroup.findMany.mockResolvedValue([]);

      const result = await service.getCart('user-123');

      expect(result.data.items).toHaveLength(2);
      expect(result.data.totals.subtotal).toBe(10000);
    });

    it('should skip modifier groups that no longer exist', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [
            mockCartItem({
              selectedModifiers: [{ modifierGroupId: 'deleted-group', modifierIds: ['mod-1'] }],
            }),
          ],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.modifierGroup.findMany.mockResolvedValue([]);

      const result = await service.getCart('user-123');

      expect(result.data.items[0].selectedModifiers).toHaveLength(0);
    });

    it('should handle a cart that has no restaurant yet', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: null,
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.modifierGroup.findMany.mockResolvedValue([]);

      const result = await service.getCart('user-123');

      expect(result.data.restaurant).toBeNull();
      expect(result.data.totals.deliveryFee).toBe(0);
      expect(result.data.totals.minimumOrder).toBe(0);
    });

    it('should label items whose menu item record was deleted', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem()],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([]);
      prismaService.modifierGroup.findMany.mockResolvedValue([]);

      const result = await service.getCart('user-123');

      expect(result.data.items[0].name).toBe('Item no longer available');
      expect(result.data.items[0].unavailable).toBe(true);
    });
  });

  describe('addItem', () => {
    it('should add an item with the price resolved from the database', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(mockCartItem());

      const result = await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 2,
      });

      expect(result.success).toBe(true);
      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          cartId: 'cart-123',
          menuItemId: 'item-123',
          quantity: 2,
          priceSnapshot: 5000,
          modifiersTotal: 0,
          totalPrice: 10000,
        }),
      });
      expect(result.data.item.totalPrice).toBe(10000);
    });

    it('should never trust a client submitted price', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ price: 5000 }));
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(mockCartItem());

      await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 1,
        price: 1,
      } as any);

      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          priceSnapshot: 5000,
          totalPrice: 5000,
        }),
      });
    });

    it('should calculate the total using modifier price adjustments', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup(),
            },
          ],
        })
      );
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(
        mockCartItem({ modifiersTotal: 500, totalPrice: 11000 })
      );

      const result = await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 2,
        selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
      });

      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          modifiersTotal: 500,
          totalPrice: 11000,
        }),
      });
      expect(result.data.item.selectedModifiers[0].modifiers[0].id).toBe('mod-2');
    });

    it('should merge with an identical existing cart item', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());
      prismaService.cartItem.findMany.mockResolvedValue([
        mockCartItem({
          quantity: 2,
          selectedModifiers: null,
        }),
      ]);
      prismaService.cartItem.update.mockResolvedValue(
        mockCartItem({ quantity: 3, totalPrice: 15000 })
      );

      const result = await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 1,
      });

      expect(prismaService.cartItem.create).not.toHaveBeenCalled();
      expect(prismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-item-123' },
        data: expect.objectContaining({ quantity: 3, totalPrice: 15000 }),
      });
      expect(result.data.item.quantity).toBe(3);
    });

    it('should throw NotFoundException when the menu item does not exist', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'nonexistent',
          quantity: 1,
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when the menu item is unavailable', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ status: 'UNAVAILABLE' }));

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the menu item is flagged unavailable', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ isAvailable: false }));

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ForbiddenException when the item belongs to another restaurant', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({ restaurantId: 'other-rest' })
      );

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
        })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when the cart already belongs to another restaurant', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart({ restaurantId: 'other-rest' }));

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the quantity exceeds the item maximum', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ maxQuantity: 5 }));

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 6,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should fall back to the configured maximum when the item has no limit set', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ maxQuantity: 0 }));
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(mockCartItem());

      const result = await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 50,
      });

      expect(result.success).toBe(true);
      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ quantity: 50 }),
      });
    });

    it('should default the quantity to one when it is not supplied', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(
        mockCartItem({ quantity: 1, totalPrice: 5000 })
      );

      await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
      } as any);

      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ quantity: 1, totalPrice: 5000 }),
      });
    });

    it('should create the cart without a restaurant when none is supplied', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart({ restaurantId: null }));
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());

      await expect(
        service.addItem('user-123', {
          menuItemId: 'item-123',
          quantity: 1,
        } as any)
      ).rejects.toThrow(ForbiddenException);

      expect(prismaService.cart.create).toHaveBeenCalledWith({
        data: { userId: 'user-123', restaurantId: null },
      });
    });

    it('should throw BadRequestException when merging exceeds the item maximum', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ maxQuantity: 5 }));
      prismaService.cartItem.findMany.mockResolvedValue([
        mockCartItem({ quantity: 4, selectedModifiers: null }),
      ]);

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 2,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a modifier group is not associated with the item', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
          selectedModifiers: [{ modifierGroupId: 'unknown-group', modifierIds: ['mod-1'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the maximum number of selections is exceeded', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                selectionMode: 'MULTIPLE',
                maxSelections: 1,
              }),
            },
          ],
        })
      );

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1', 'mod-2'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a selected modifier is unavailable', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                modifiers: [
                  {
                    id: 'mod-1',
                    name: 'Thin',
                    priceAdjustment: 0,
                    isAvailable: false,
                    displayOrder: 0,
                    description: null,
                    imageUrl: null,
                    modifierGroupId: 'group-1',
                  },
                ],
              }),
            },
          ],
        })
      );

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a required modifier group has no selection', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                isRequired: true,
                minSelections: 1,
              }),
            },
          ],
        })
      );

      await expect(
        service.addItem('user-123', {
          restaurantId: 'rest-123',
          menuItemId: 'item-123',
          quantity: 1,
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle a menu item that has no modifier groups attached', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({ modifierGroups: undefined })
      );
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(mockCartItem());

      const result = await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 1,
      });

      expect(result.success).toBe(true);
      expect(result.data.item.selectedModifiers).toHaveLength(0);
    });
  });

  describe('updateItem', () => {
    it('should update the quantity and recalculate the total', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());
      prismaService.cartItem.update.mockResolvedValue(
        mockCartItem({ quantity: 3, totalPrice: 15000 })
      );

      const result = await service.updateItem('user-123', 'cart-item-123', {
        quantity: 3,
      });

      expect(result.success).toBe(true);
      expect(prismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-item-123' },
        data: expect.objectContaining({
          quantity: 3,
          priceSnapshot: 5000,
          totalPrice: 15000,
        }),
      });
      expect(result.data.item.quantity).toBe(3);
    });

    it('should update the modifiers and recalculate the total', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup(),
            },
          ],
        })
      );
      prismaService.cartItem.update.mockResolvedValue(
        mockCartItem({ modifiersTotal: 500, totalPrice: 11000 })
      );

      const result = await service.updateItem('user-123', 'cart-item-123', {
        selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
      });

      expect(prismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-item-123' },
        data: expect.objectContaining({
          modifiersTotal: 500,
          totalPrice: 11000,
        }),
      });
      expect(result.data.item.selectedModifiers[0].modifiers[0].id).toBe('mod-2');
    });

    it('should throw NotFoundException when the cart item does not exist', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(null);

      await expect(service.updateItem('user-123', 'nonexistent', { quantity: 2 })).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException when the cart item belongs to another user', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'other-user' } })
      );

      await expect(
        service.updateItem('user-123', 'cart-item-123', { quantity: 2 })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when no fields are provided', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );

      await expect(service.updateItem('user-123', 'cart-item-123', {})).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw BadRequestException when the quantity exceeds the maximum', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ maxQuantity: 5 }));

      await expect(
        service.updateItem('user-123', 'cart-item-123', { quantity: 6 })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the new modifiers break the selection limits', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                selectionMode: 'MULTIPLE',
                maxSelections: 1,
              }),
            },
          ],
        })
      );

      await expect(
        service.updateItem('user-123', 'cart-item-123', {
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1', 'mod-2'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when the underlying menu item no longer exists', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(
        service.updateItem('user-123', 'cart-item-123', { quantity: 2 })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when the underlying menu item is unavailable', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ status: 'UNAVAILABLE' }));

      await expect(
        service.updateItem('user-123', 'cart-item-123', { quantity: 2 })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the modifier group is unavailable', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({ isAvailable: false }),
            },
          ],
        })
      );

      await expect(
        service.updateItem('user-123', 'cart-item-123', {
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when the minimum number of selections is not met', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                selectionMode: 'MULTIPLE',
                minSelections: 2,
                maxSelections: 3,
              }),
            },
          ],
        })
      );

      await expect(
        service.updateItem('user-123', 'cart-item-123', {
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1'] }],
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should clear the stored modifiers when an empty selection is supplied', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({
          cart: { userId: 'user-123' },
          selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-1'] }],
        })
      );
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem());
      prismaService.cartItem.update.mockResolvedValue(
        mockCartItem({ modifiersTotal: 0, totalPrice: 10000 })
      );

      const result = await service.updateItem('user-123', 'cart-item-123', {
        selectedModifiers: [],
      });

      expect(prismaService.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-item-123' },
        data: expect.objectContaining({
          selectedModifiers: Prisma.JsonNull,
          modifiersTotal: 0,
          totalPrice: 10000,
        }),
      });
      expect(result.data.item.selectedModifiers).toHaveLength(0);
    });
  });

  describe('removeItem', () => {
    it('should remove the cart item', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'user-123' } })
      );
      prismaService.cartItem.delete.mockResolvedValue({});

      const result = await service.removeItem('user-123', 'cart-item-123');

      expect(result.success).toBe(true);
      expect(prismaService.cartItem.delete).toHaveBeenCalledWith({
        where: { id: 'cart-item-123' },
      });
    });

    it('should throw NotFoundException when the cart item does not exist', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(null);

      await expect(service.removeItem('user-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException when the cart item belongs to another user', async () => {
      prismaService.cartItem.findUnique.mockResolvedValue(
        mockCartItem({ cart: { userId: 'other-user' } })
      );

      await expect(service.removeItem('user-123', 'cart-item-123')).rejects.toThrow(
        ForbiddenException
      );
    });
  });

  describe('clearCart', () => {
    it('should delete the cart and its items', async () => {
      prismaService.cart.findUnique.mockResolvedValue(mockCart());
      prismaService.cart.delete.mockResolvedValue({});

      const result = await service.clearCart('user-123');

      expect(result.success).toBe(true);
      expect(prismaService.cart.delete).toHaveBeenCalledWith({
        where: { id: 'cart-123' },
      });
    });

    it('should succeed when there is no cart to clear', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      const result = await service.clearCart('user-123');

      expect(result.success).toBe(true);
      expect(prismaService.cart.delete).not.toHaveBeenCalled();
    });
  });

  describe('calculate', () => {
    it('should return zero totals for an empty cart', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({ restaurant: mockRestaurant(), items: [] })
      );

      const result = await service.calculate('user-123');

      expect(result.success).toBe(true);
      expect(result.data.items).toHaveLength(0);
      expect(result.data.totals.subtotal).toBe(0);
      expect(result.data.totals.total).toBe(0);
    });

    it('should calculate subtotal, delivery fee, service fee and total', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 2, totalPrice: 10000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.address.findFirst.mockResolvedValue(null);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123');

      expect(result.data.totals.subtotal).toBe(10000);
      expect(result.data.totals.deliveryFee).toBe(200);
      expect(result.data.totals.serviceFee).toBe(500);
      expect(result.data.totals.discount).toBe(0);
      expect(result.data.totals.total).toBe(10700);
    });

    it('should use the delivery zone fee when the location is supplied', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([
        {
          id: 'zone-1',
          restaurantId: 'rest-123',
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
          deliveryFee: 350,
          minimumOrder: 500,
          isActive: true,
        },
      ]);

      const result = await service.calculate('user-123', {
        latitude: 6.4541,
        longitude: 3.4763,
      });

      expect(result.data.totals.deliveryFee).toBe(350);
      expect(result.data.totals.subtotal).toBe(5000);
      expect(result.data.totals.serviceFee).toBe(250);
      expect(result.data.totals.total).toBe(5600);
    });

    it('should fall back to the user default address when no coordinates are given', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.address.findFirst.mockResolvedValue({
        latitude: 6.4541,
        longitude: 3.4763,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        {
          id: 'zone-1',
          restaurantId: 'rest-123',
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
          deliveryFee: 400,
          minimumOrder: 500,
          isActive: true,
        },
      ]);

      const result = await service.calculate('user-123');

      expect(prismaService.address.findFirst).toHaveBeenCalled();
      expect(result.data.totals.deliveryFee).toBe(400);
    });

    it('should return zero delivery fee when the restaurant does not deliver', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant({ isDeliveryAvailable: false }),
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);

      const result = await service.calculate('user-123', {
        latitude: 6.4541,
        longitude: 3.4763,
      });

      expect(result.data.totals.deliveryFee).toBe(0);
      expect(result.data.totals.total).toBe(5250);
    });

    it('should reflect a menu item price change since it was added to the cart', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 2, priceSnapshot: 5000, totalPrice: 10000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem({ price: 6000 })]);
      prismaService.address.findFirst.mockResolvedValue(null);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123');

      expect(result.data.items[0].price).toBe(6000);
      expect(result.data.items[0].totalPrice).toBe(12000);
      expect(result.data.totals.subtotal).toBe(12000);
      expect(result.data.totals.total).toBe(12800);
    });

    it('should reflect a modifier price change since it was added to the cart', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [
            mockCartItem({
              quantity: 1,
              priceSnapshot: 5000,
              modifiersTotal: 500,
              totalPrice: 5500,
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
            }),
          ],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                modifiers: [
                  {
                    id: 'mod-2',
                    name: 'Thick',
                    description: 'Thick crust',
                    priceAdjustment: 900,
                    isAvailable: true,
                    displayOrder: 1,
                    imageUrl: null,
                    modifierGroupId: 'group-1',
                  },
                ],
              }),
            },
          ],
        }),
      ]);
      prismaService.address.findFirst.mockResolvedValue(null);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123');

      expect(result.data.items[0].modifiersTotal).toBe(900);
      expect(result.data.items[0].totalPrice).toBe(5900);
      expect(result.data.totals.subtotal).toBe(5900);
    });

    it('should throw BadRequestException when a cart item is no longer available', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem()],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({ status: 'UNAVAILABLE', isAvailable: false }),
      ]);

      await expect(service.calculate('user-123')).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when a cart item no longer references a menu item', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem()],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([]);

      await expect(service.calculate('user-123')).rejects.toThrow(NotFoundException);
    });

    it('should report that the minimum order is not met', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant({ minimumOrder: 10000 }),
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.address.findFirst.mockResolvedValue(null);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123');

      expect(result.data.totals.minimumOrder).toBe(10000);
      expect(result.data.totals.meetsMinimumOrder).toBe(false);
    });

    it('should fall back to the restaurant delivery fee when no zones are configured', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123', {
        latitude: 6.4541,
        longitude: 3.4763,
      });

      expect(result.data.totals.deliveryFee).toBe(200);
    });

    it('should return zero delivery fee when the cart has no restaurant', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: null,
          items: [mockCartItem({ quantity: 1, totalPrice: 5000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);

      const result = await service.calculate('user-123', {
        latitude: 6.4541,
        longitude: 3.4763,
      });

      expect(result.data.totals.deliveryFee).toBe(0);
      expect(result.data.totals.total).toBe(5250);
    });

    it('should throw BadRequestException when a modifier is no longer valid on recalculation', async () => {
      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [
            mockCartItem({
              quantity: 1,
              selectedModifiers: [{ modifierGroupId: 'group-1', modifierIds: ['mod-2'] }],
            }),
          ],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([
        mockMenuItem({
          modifierGroups: [
            {
              modifierGroupId: 'group-1',
              modifierGroup: mockModifierGroup({
                modifiers: [
                  {
                    id: 'mod-2',
                    name: 'Thick',
                    description: 'Thick crust',
                    priceAdjustment: 500,
                    isAvailable: false,
                    displayOrder: 1,
                    imageUrl: null,
                    modifierGroupId: 'group-1',
                  },
                ],
              }),
            },
          ],
        }),
      ]);

      await expect(service.calculate('user-123')).rejects.toThrow(BadRequestException);
    });

    it('should return an empty result when the user has no cart at all', async () => {
      prismaService.cart.findUnique.mockResolvedValue(null);

      const result = await service.calculate('user-123');

      expect(result.data.cartId).toBeNull();
      expect(result.data.restaurant).toBeNull();
      expect(result.data.items).toHaveLength(0);
      expect(result.data.totals.subtotal).toBe(0);
    });

    it('should use the default service fee rate when the config value is missing', async () => {
      delete configValues['app.serviceFeeRate'];

      prismaService.cart.findUnique.mockResolvedValue(
        mockCart({
          restaurant: mockRestaurant(),
          items: [mockCartItem({ quantity: 1, totalPrice: 10000 })],
        })
      );
      prismaService.menuItem.findMany.mockResolvedValue([mockMenuItem()]);
      prismaService.address.findFirst.mockResolvedValue(null);
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.calculate('user-123');

      expect(result.data.totals.subtotal).toBe(5000);
      expect(result.data.totals.serviceFee).toBe(250);
    });

    it('should use the default quantity limit when the config value is missing', async () => {
      delete configValues['app.maxCartQuantityPerItem'];

      prismaService.cart.findUnique.mockResolvedValue(null);
      prismaService.cart.create.mockResolvedValue(mockCart());
      prismaService.menuItem.findUnique.mockResolvedValue(mockMenuItem({ maxQuantity: 0 }));
      prismaService.cartItem.findMany.mockResolvedValue([]);
      prismaService.cartItem.create.mockResolvedValue(mockCartItem());

      await service.addItem('user-123', {
        restaurantId: 'rest-123',
        menuItemId: 'item-123',
        quantity: 99,
      });

      expect(prismaService.cartItem.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ quantity: 99 }),
      });
    });
  });
});
