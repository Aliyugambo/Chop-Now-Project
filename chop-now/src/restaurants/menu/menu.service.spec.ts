import { Test, TestingModule } from '@nestjs/testing';
import { MenuService } from './menu.service';
import { PrismaService } from '../../database/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

describe('MenuService', () => {
  let service: MenuService;
  let prismaService: {
    menu: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    restaurant: {
      findUnique: jest.Mock;
    };
    user: { findUnique: jest.Mock };
  };

  const mockMenu = (overrides = {}) => ({
    id: 'menu-123',
    restaurantId: 'rest-123',
    name: 'Main Menu',
    description: 'Our full menu',
    imageUrl: 'https://example.com/menu.jpg',
    displayOrder: 0,
    status: 'ACTIVE',
    isDeliveryOnly: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      menu: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      restaurant: {
        findUnique: jest.fn(),
      },
      user: { findUnique: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [MenuService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<MenuService>(MenuService);
  });

  describe('create', () => {
    it('should create menu for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(null);
      prismaService.menu.create.mockResolvedValue(mockMenu());

      const result = await service.create('owner-123', 'rest-123', {
        name: 'Main Menu',
        description: 'Our full menu',
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Menu created successfully');
      expect(prismaService.menu.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Main Menu',
            restaurantId: 'rest-123',
            status: 'ACTIVE',
          }),
        })
      );
    });

    it('should allow admin to create menu', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.menu.findFirst.mockResolvedValue(null);
      prismaService.menu.create.mockResolvedValue(mockMenu());

      const result = await service.create('admin-123', 'rest-123', { name: 'New Menu' });

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.create('other-123', 'rest-123', { name: 'Menu' })).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.create('user-123', 'nonexistent', { name: 'Menu' })).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ConflictException for duplicate menu name', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu({ id: 'existing' }));

      await expect(service.create('owner-123', 'rest-123', { name: 'Main Menu' })).rejects.toThrow(
        ConflictException
      );
    });

    it('should set default values for optional fields', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(null);
      prismaService.menu.create.mockResolvedValue(mockMenu());

      await service.create('owner-123', 'rest-123', { name: 'Menu' });

      expect(prismaService.menu.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            isDeliveryOnly: false,
            displayOrder: 0,
            status: 'ACTIVE',
          }),
        })
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated menus sorted by display order', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findMany.mockResolvedValue([
        mockMenu({ displayOrder: 0 }),
        mockMenu({ id: 'menu-456', displayOrder: 1 }),
      ]);
      prismaService.menu.count.mockResolvedValue(2);

      const result = await service.findAll('owner-123', 'rest-123', {});

      expect(result.success).toBe(true);
      expect(result.message).toBe('Menus retrieved successfully');
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(result.meta.page).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should exclude HIDDEN menus', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findMany.mockResolvedValue([mockMenu()]);
      prismaService.menu.count.mockResolvedValue(1);

      const result = await service.findAll('owner-123', 'rest-123', { page: 2, limit: 10 });

      expect(prismaService.menu.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { not: 'HIDDEN' },
          }),
          skip: 10,
          take: 10,
        })
      );
    });

    it('should cap limit at 100', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findMany.mockResolvedValue([]);
      prismaService.menu.count.mockResolvedValue(0);

      await service.findAll('owner-123', 'rest-123', { limit: 200 });

      expect(prismaService.menu.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 })
      );
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });

      await expect(service.findAll('other-123', 'rest-123', {})).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findAll('user-123', 'nonexistent', {})).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('findOne', () => {
    it('should return menu with categories and items', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(
        mockMenu({
          categories: [
            {
              id: 'cat-1',
              name: 'Appetizers',
              isAvailable: true,
              items: [{ id: 'item-1', name: 'Bruschetta' }],
            },
          ],
        })
      );

      const result = await service.findOne('owner-123', 'rest-123', 'menu-123');

      expect(result.success).toBe(true);
      expect(prismaService.menu.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            categories: expect.any(Object),
          }),
        })
      );
    });

    it('should throw NotFoundException when menu does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(null);

      await expect(service.findOne('owner-123', 'rest-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should exclude unavailable categories and items', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu());

      await service.findOne('owner-123', 'rest-123', 'menu-123');

      expect(prismaService.menu.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            categories: expect.objectContaining({
              where: { isAvailable: true },
            }),
          }),
        })
      );
    });
  });

  describe('update', () => {
    it('should update menu for owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst
        .mockResolvedValueOnce(mockMenu({ name: 'Main Menu' }))
        .mockResolvedValueOnce(null);
      prismaService.menu.update.mockResolvedValue(mockMenu({ name: 'Updated Menu' }));

      const result = await service.update('owner-123', 'rest-123', 'menu-123', {
        name: 'Updated Menu',
      });

      expect(result.success).toBe(true);
      expect(prismaService.menu.update).toHaveBeenCalledWith({
        where: { id: 'menu-123' },
        data: { name: 'Updated Menu' },
      });
    });

    it('should throw NotFoundException when menu does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'nonexistent', { name: 'New' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu());

      await expect(
        service.update('other-123', 'rest-123', 'menu-123', { name: 'New' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when name already taken', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst
        .mockResolvedValueOnce(mockMenu({ name: 'Old Name' }))
        .mockResolvedValueOnce(mockMenu({ id: 'other-menu', name: 'New Name' }));

      await expect(
        service.update('owner-123', 'rest-123', 'menu-123', { name: 'New Name' })
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when no valid fields to update', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu());

      await expect(service.update('owner-123', 'rest-123', 'menu-123', {})).rejects.toThrow(
        BadRequestException
      );
    });

    it('should allow admin to update any menu', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'other-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.menu.findFirst
        .mockResolvedValueOnce(mockMenu({ name: 'Old Name' }))
        .mockResolvedValueOnce(null);
      prismaService.menu.update.mockResolvedValue(mockMenu());

      const result = await service.update('admin-123', 'rest-123', 'menu-123', {
        name: 'Updated',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('remove', () => {
    it('should delete menu for owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu());
      prismaService.menu.delete.mockResolvedValue({} as any);

      const result = await service.remove('owner-123', 'rest-123', 'menu-123');

      expect(result.success).toBe(true);
      expect(prismaService.menu.delete).toHaveBeenCalledWith({ where: { id: 'menu-123' } });
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });
      prismaService.menu.findFirst.mockResolvedValue(mockMenu());

      await expect(service.remove('other-123', 'rest-123', 'menu-123')).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when menu does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.menu.findFirst.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'rest-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });
  });
});
