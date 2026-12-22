import { Test, TestingModule } from '@nestjs/testing';
import { MenuItemService } from './menu-item.service';
import { PrismaService } from '../../database/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

describe('MenuItemService', () => {
  let service: MenuItemService;
  let prismaService: {
    menuItem: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    menuCategory: {
      findUnique: jest.Mock;
    };
    modifierGroup: {
      findUnique: jest.Mock;
    };
    modifier: {
      findMany: jest.Mock;
    };
    menuItemModifierGroup: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      menuItem: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      menuCategory: {
        findUnique: jest.fn(),
      },
      modifierGroup: {
        findUnique: jest.fn(),
      },
      modifier: {
        findMany: jest.fn(),
      },
      menuItemModifierGroup: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [MenuItemService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<MenuItemService>(MenuItemService);
  });

  describe('create', () => {
    it('should create menu item in category', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menuId: 'menu-123',
        menu: { restaurantId: 'rest-123' },
      });
      prismaService.menuItem.findFirst.mockResolvedValue(null);
      prismaService.menuItem.create.mockResolvedValue({
        id: 'item-123',
        menuId: 'menu-123',
        menuCategoryId: 'cat-123',
        restaurantId: 'rest-123',
        name: 'Margherita',
        price: 5000,
        status: 'AVAILABLE',
        isPopular: false,
        displayOrder: 0,
        isAvailable: true,
      });

      const result = await service.create('owner-123', 'rest-123', 'cat-123', {
        name: 'Margherita',
        price: 5000,
      });

      expect(result.success).toBe(true);
      expect(prismaService.menuItem.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Margherita',
            price: 5000,
            menuId: 'menu-123',
            restaurantId: 'rest-123',
          }),
        })
      );
    });

    it('should throw NotFoundException when category not found', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue(null);

      await expect(
        service.create('owner-123', 'rest-123', 'nonexistent', { name: 'Item', price: 100 })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when category belongs to different restaurant', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menuId: 'menu-123',
        menu: { restaurantId: 'other-rest' },
      });

      await expect(
        service.create('owner-123', 'rest-123', 'cat-123', { name: 'Item', price: 100 })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when item name already exists', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menuId: 'menu-123',
        menu: { restaurantId: 'rest-123' },
      });
      prismaService.menuItem.findFirst.mockResolvedValue({ id: 'existing' });

      await expect(
        service.create('owner-123', 'rest-123', 'cat-123', { name: 'Margherita', price: 5000 })
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated items sorted by display order', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menu: { restaurantId: 'rest-123' },
      });
      prismaService.menuItem.findMany.mockResolvedValue([
        {
          id: 'item-1',
          name: 'Pizza',
          displayOrder: 0,
          price: 5000,
          status: 'AVAILABLE',
          isAvailable: true,
        },
        {
          id: 'item-2',
          name: 'Pasta',
          displayOrder: 1,
          price: 4000,
          status: 'AVAILABLE',
          isAvailable: true,
        },
      ]);
      prismaService.menuItem.count.mockResolvedValue(2);

      const result = await service.findAll('rest-123', 'cat-123', {});

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(prismaService.menuItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
        })
      );
    });

    it('should throw NotFoundException when category does not exist', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue(null);

      await expect(service.findAll('rest-123', 'nonexistent', {})).rejects.toThrow(
        NotFoundException
      );
    });

    it('should reject invalid pagination values', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menu: { restaurantId: 'rest-123' },
      });

      await expect(
        service.findAll('rest-123', 'cat-123', { page: Number.NaN, limit: Number.NaN })
      ).rejects.toThrow(BadRequestException);
      expect(prismaService.menuItem.findMany).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when category belongs to different restaurant', async () => {
      prismaService.menuCategory.findUnique.mockResolvedValue({
        id: 'cat-123',
        menu: { restaurantId: 'other-rest' },
      });

      await expect(service.findAll('rest-123', 'cat-123', {})).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findOne', () => {
    it('should return menu item with modifier groups', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        menuId: 'menu-123',
        menuCategoryId: 'cat-123',
        restaurantId: 'rest-123',
        name: 'Margherita',
        price: 5000,
        description: 'Classic',
        imageUrl: 'https://example.com/img.jpg',
        status: 'AVAILABLE',
        isPopular: false,
        displayOrder: 0,
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroup: {
              id: 'group-1',
              name: 'Crust Size',
              selectionMode: 'SINGLE',
              minSelections: 1,
              maxSelections: 1,
              isRequired: true,
              modifiers: [
                {
                  id: 'mod-1',
                  name: 'Thin',
                  priceAdjustment: 0,
                  isAvailable: true,
                  displayOrder: 0,
                },
              ],
            },
          },
        ],
      });

      const result = await service.findOne('rest-123', 'item-123');

      expect(result.success).toBe(true);
      expect(result.data.modifierGroups).toHaveLength(1);
      expect(result.data.modifierGroups[0].modifiers).toHaveLength(1);
    });

    it('should throw NotFoundException when item does not exist', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(service.findOne('rest-123', 'nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when item belongs to different restaurant', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'other-rest',
      });

      await expect(service.findOne('rest-123', 'item-123')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('should update menu item for owner', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        menuCategoryId: 'cat-123',
        name: 'Margherita',
      });
      prismaService.menuItem.update.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Updated Pizza',
        price: 5500,
      });

      const result = await service.update('owner-123', 'rest-123', 'item-123', {
        name: 'Updated Pizza',
        price: 5500,
      });

      expect(result.success).toBe(true);
    });

    it('should throw NotFoundException when item does not exist', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'nonexistent', { name: 'New' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'other-rest',
        menuCategoryId: 'cat-123',
        name: 'Old Name',
      });

      await expect(
        service.update('owner-123', 'rest-123', 'item-123', { name: 'New' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when name already taken', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        menuCategoryId: 'cat-123',
        name: 'Old Name',
      });
      prismaService.menuItem.findFirst.mockResolvedValue({ id: 'other-item' });

      await expect(
        service.update('owner-123', 'rest-123', 'item-123', { name: 'New Name' })
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when no valid fields to update', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        menuCategoryId: 'cat-123',
        name: 'Name',
      });

      await expect(service.update('owner-123', 'rest-123', 'item-123', {})).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('remove', () => {
    it('should delete menu item for owner', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
      });
      prismaService.menuItem.delete.mockResolvedValue({} as any);

      const result = await service.remove('owner-123', 'rest-123', 'item-123');

      expect(result.success).toBe(true);
    });

    it('should throw NotFoundException when item does not exist', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'rest-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'other-rest',
      });

      await expect(service.remove('owner-123', 'rest-123', 'item-123')).rejects.toThrow(
        ForbiddenException
      );
    });
  });

  describe('calculatePrice', () => {
    it('should calculate base price with no modifiers', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Margherita',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [],
      });

      const result = await service.calculatePrice('rest-123', 'item-123', []);

      expect(result.success).toBe(true);
      expect(result.data.basePrice).toBe(5000);
      expect(result.data.totalPrice).toBe(5000);
      expect(result.data.modifiersTotal).toBe(0);
      expect(result.data.hasModifiers).toBe(false);
    });

    it('should calculate price with modifiers', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Crust Size',
              selectionMode: 'SINGLE',
              minSelections: 1,
              maxSelections: 1,
              isRequired: true,
              isAvailable: true,
              modifiers: [
                { id: 'mod-1', name: 'Thin', priceAdjustment: 0, isAvailable: true },
                { id: 'mod-2', name: 'Thick', priceAdjustment: 500, isAvailable: true },
              ],
            },
          },
        ],
      });

      const result = await service.calculatePrice('rest-123', 'item-123', [
        { modifierGroupId: 'group-1', modifierIds: ['mod-2'] },
      ]);

      expect(result.data.basePrice).toBe(5000);
      expect(result.data.totalPrice).toBe(5500);
      expect(result.data.modifiersTotal).toBe(500);
      expect(result.data.hasModifiers).toBe(true);
    });

    it('should handle multiple modifiers from same group', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Burger',
        price: 4000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Extras',
              selectionMode: 'MULTIPLE',
              minSelections: 0,
              maxSelections: 3,
              isRequired: false,
              isAvailable: true,
              modifiers: [
                { id: 'mod-1', name: 'Cheese', priceAdjustment: 200, isAvailable: true },
                { id: 'mod-2', name: 'Bacon', priceAdjustment: 300, isAvailable: true },
                { id: 'mod-3', name: 'Egg', priceAdjustment: 150, isAvailable: true },
              ],
            },
          },
        ],
      });

      const result = await service.calculatePrice('rest-123', 'item-123', [
        { modifierGroupId: 'group-1', modifierIds: ['mod-1', 'mod-2', 'mod-3'] },
      ]);

      expect(result.data.totalPrice).toBe(4650);
      expect(result.data.modifiersTotal).toBe(650);
    });

    it('should throw NotFoundException when item does not exist', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(service.calculatePrice('rest-123', 'nonexistent', [])).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'other-rest',
      });

      await expect(service.calculatePrice('rest-123', 'item-123', [])).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw BadRequestException when item is unavailable', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'UNAVAILABLE',
        isAvailable: false,
        modifierGroups: [],
      });

      await expect(service.calculatePrice('rest-123', 'item-123', [])).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw BadRequestException when modifier group not associated with item', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'unknown-group', modifierIds: ['mod-1'] },
        ])
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when required group has no selection', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Size',
              selectionMode: 'SINGLE',
              minSelections: 1,
              maxSelections: 1,
              isRequired: true,
              modifiers: [{ id: 'mod-1', name: 'Large', priceAdjustment: 500, isAvailable: true }],
            },
          },
        ],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'group-1', modifierIds: [] },
        ])
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when min selections not met', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Toppings',
              selectionMode: 'MULTIPLE',
              minSelections: 2,
              maxSelections: 5,
              isRequired: false,
              modifiers: [
                { id: 'mod-1', name: 'Pepperoni', priceAdjustment: 200, isAvailable: true },
                { id: 'mod-2', name: 'Mushroom', priceAdjustment: 150, isAvailable: true },
              ],
            },
          },
        ],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'group-1', modifierIds: ['mod-1'] },
        ])
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when max selections exceeded', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Cheese',
              selectionMode: 'MULTIPLE',
              minSelections: 0,
              maxSelections: 1,
              isRequired: false,
              modifiers: [
                { id: 'mod-1', name: 'Extra Cheese', priceAdjustment: 200, isAvailable: true },
                { id: 'mod-2', name: 'Double Cheese', priceAdjustment: 400, isAvailable: true },
              ],
            },
          },
        ],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'group-1', modifierIds: ['mod-1', 'mod-2'] },
        ])
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when modifier group is unavailable', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Size',
              selectionMode: 'SINGLE',
              minSelections: 0,
              maxSelections: 1,
              isRequired: false,
              isAvailable: false,
              modifiers: [{ id: 'mod-1', name: 'Large', priceAdjustment: 500, isAvailable: true }],
            },
          },
        ],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'group-1', modifierIds: ['mod-1'] },
        ])
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when a selected modifier is unavailable', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
        name: 'Pizza',
        price: 5000,
        status: 'AVAILABLE',
        isAvailable: true,
        modifierGroups: [
          {
            modifierGroupId: 'group-1',
            modifierGroup: {
              id: 'group-1',
              name: 'Size',
              selectionMode: 'SINGLE',
              minSelections: 0,
              maxSelections: 1,
              isRequired: false,
              isAvailable: true,
              modifiers: [{ id: 'mod-1', name: 'Large', priceAdjustment: 500, isAvailable: false }],
            },
          },
        ],
      });

      await expect(
        service.calculatePrice('rest-123', 'item-123', [
          { modifierGroupId: 'group-1', modifierIds: ['mod-1'] },
        ])
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('assignModifierGroup', () => {
    it('should assign modifier group to menu item', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
      });
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
      });
      prismaService.menuItemModifierGroup.findUnique.mockResolvedValue(null);
      prismaService.menuItemModifierGroup.create.mockResolvedValue({});

      const result = await service.assignModifierGroup('rest-123', 'item-123', 'group-1');

      expect(result.success).toBe(true);
      expect(prismaService.menuItemModifierGroup.create).toHaveBeenCalledWith({
        data: { menuItemId: 'item-123', modifierGroupId: 'group-1' },
      });
    });

    it('should throw ConflictException when group already assigned', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue({
        id: 'item-123',
        restaurantId: 'rest-123',
      });
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
      });
      prismaService.menuItemModifierGroup.findUnique.mockResolvedValue({ id: 'link-123' });

      await expect(service.assignModifierGroup('rest-123', 'item-123', 'group-1')).rejects.toThrow(
        ConflictException
      );
    });

    it('should throw NotFoundException when item not found', async () => {
      prismaService.menuItem.findUnique.mockResolvedValue(null);

      await expect(
        service.assignModifierGroup('rest-123', 'nonexistent', 'group-1')
      ).rejects.toThrow(NotFoundException);
    });
  });
});
