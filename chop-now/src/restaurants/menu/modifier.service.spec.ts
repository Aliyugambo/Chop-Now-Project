import { Test, TestingModule } from '@nestjs/testing';
import { ModifierService } from './modifier.service';
import { PrismaService } from '../../database/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

describe('ModifierService', () => {
  let service: ModifierService;
  let prismaService: {
    modifier: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    modifierGroup: {
      findUnique: jest.Mock;
    };
    user: { findUnique: jest.Mock };
  };

  const mockModifier = (overrides = {}) => ({
    id: 'mod-123',
    modifierGroupId: 'group-123',
    name: 'Thin Crust',
    description: 'Thin and crispy',
    priceAdjustment: 500,
    imageUrl: 'https://example.com/thin.jpg',
    isAvailable: true,
    displayOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      modifier: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      modifierGroup: {
        findUnique: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ModifierService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<ModifierService>(ModifierService);
  });

  describe('create', () => {
    it('should create modifier for restaurant owner', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.findFirst.mockResolvedValue(null);
      prismaService.modifier.create.mockResolvedValue(mockModifier());

      const result = await service.create('owner-123', 'rest-123', 'group-123', {
        name: 'Thin Crust',
        priceAdjustment: 500,
      });

      expect(result.success).toBe(true);
      expect(prismaService.modifier.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Thin Crust',
            priceAdjustment: 500,
            isAvailable: true,
          }),
        })
      );
    });

    it('should allow admin to create modifier', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.modifier.findFirst.mockResolvedValue(null);
      prismaService.modifier.create.mockResolvedValue(mockModifier());

      const result = await service.create('admin-123', 'rest-123', 'group-123', {
        name: 'Thin Crust',
      });

      expect(result.success).toBe(true);
    });

    it('should throw NotFoundException when group not found', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue(null);

      await expect(
        service.create('owner-123', 'rest-123', 'nonexistent', { name: 'Mod' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when group belongs to different restaurant', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'other-rest',
      });

      await expect(
        service.create('owner-123', 'rest-123', 'group-123', { name: 'Mod' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException for non-owner non-admin', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(
        service.create('customer-123', 'rest-123', 'group-123', { name: 'Mod' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException for duplicate modifier name', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.findFirst.mockResolvedValue({ id: 'existing' });

      await expect(
        service.create('owner-123', 'rest-123', 'group-123', { name: 'Thin Crust' })
      ).rejects.toThrow(ConflictException);
    });

    it('should set default values for optional fields', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.findFirst.mockResolvedValue(null);
      prismaService.modifier.create.mockResolvedValue(mockModifier());

      await service.create('owner-123', 'rest-123', 'group-123', { name: 'Thin Crust' });

      expect(prismaService.modifier.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            priceAdjustment: 0,
            isAvailable: true,
          }),
        })
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated modifiers sorted by display order', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
      });
      prismaService.modifier.findMany.mockResolvedValue([
        mockModifier({ displayOrder: 0 }),
        mockModifier({ id: 'mod-2', name: 'Thick Crust', displayOrder: 1 }),
      ]);
      prismaService.modifier.count.mockResolvedValue(2);

      const result = await service.findAll('rest-123', 'group-123', {});

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
      expect(prismaService.modifier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
        })
      );
    });

    it('should throw NotFoundException when group not found', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue(null);

      await expect(service.findAll('rest-123', 'nonexistent', {})).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException when group belongs to different restaurant', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'other-rest',
      });

      await expect(service.findAll('rest-123', 'group-123', {})).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should cap limit at 100', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
      });
      prismaService.modifier.findMany.mockResolvedValue([]);
      prismaService.modifier.count.mockResolvedValue(0);

      await service.findAll('rest-123', 'group-123', { limit: 200 });

      expect(prismaService.modifier.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 })
      );
    });
  });

  describe('findOne', () => {
    it('should return modifier', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        restaurantId: 'rest-123',
      });

      const result = await service.findOne('rest-123', 'mod-123');

      expect(result.success).toBe(true);
      expect(result.data.name).toBe('Thin Crust');
    });

    it('should throw NotFoundException when modifier does not exist', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(null);

      await expect(service.findOne('rest-123', 'nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        restaurantId: 'other-rest',
      });

      await expect(service.findOne('rest-123', 'mod-123')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('should update modifier for owner', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.findFirst.mockResolvedValue(null);
      prismaService.modifier.update.mockResolvedValue(
        mockModifier({ name: 'Updated Thin Crust', priceAdjustment: 600 })
      );

      const result = await service.update('owner-123', 'rest-123', 'mod-123', {
        name: 'Updated Thin Crust',
        priceAdjustment: 600,
      });

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(
        service.update('customer-123', 'rest-123', 'mod-123', { name: 'New' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when modifier does not exist', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'nonexistent', { name: 'New' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when group belongs to different restaurant', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'other-rest',
      });

      await expect(
        service.update('owner-123', 'rest-123', 'mod-123', { name: 'New' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when name already taken', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.findFirst.mockResolvedValue({ id: 'other' });

      await expect(
        service.update('owner-123', 'rest-123', 'mod-123', { name: 'New Name' })
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when no valid fields to update', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });

      await expect(service.update('owner-123', 'rest-123', 'mod-123', {})).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('remove', () => {
    it('should delete modifier for owner', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'rest-123',
        restaurant: { ownerId: 'owner-123' },
      });
      prismaService.modifier.delete.mockResolvedValue({} as any);

      const result = await service.remove('owner-123', 'rest-123', 'mod-123');

      expect(result.success).toBe(true);
    });

    it('should throw NotFoundException when modifier does not exist', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'rest-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.modifier.findUnique.mockResolvedValue(mockModifier());
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-123',
        restaurantId: 'other-rest',
      });

      await expect(service.remove('owner-123', 'rest-123', 'mod-123')).rejects.toThrow(
        ForbiddenException
      );
    });
  });
});
