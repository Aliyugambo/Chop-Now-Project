import { Test, TestingModule } from '@nestjs/testing';
import { ModifierGroupService } from './modifier-group.service';
import { PrismaService } from '../../database/prisma.service';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

describe('ModifierGroupService', () => {
  let service: ModifierGroupService;
  let prismaService: {
    modifierGroup: {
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

  beforeEach(async () => {
    prismaService = {
      modifierGroup: {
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
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ModifierGroupService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<ModifierGroupService>(ModifierGroupService);
  });

  describe('create', () => {
    it('should create modifier group for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.modifierGroup.findFirst.mockResolvedValue(null);
      prismaService.modifierGroup.create.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
        description: 'Choose your crust',
        selectionMode: 'SINGLE',
        minSelections: 0,
        maxSelections: 1,
        isRequired: false,
        displayOrder: 0,
        isAvailable: true,
      });

      const result = await service.create('owner-123', 'rest-123', {
        name: 'Crust Size',
        description: 'Choose your crust',
      });

      expect(result.success).toBe(true);
      expect(prismaService.modifierGroup.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Crust Size',
            selectionMode: 'SINGLE',
            maxSelections: 1,
          }),
        })
      );
    });

    it('should allow admin to create modifier group', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.modifierGroup.findFirst.mockResolvedValue(null);
      prismaService.modifierGroup.create.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
        selectionMode: 'SINGLE',
        minSelections: 0,
        maxSelections: 1,
        isRequired: false,
        displayOrder: 0,
        isAvailable: true,
      });

      const result = await service.create('admin-123', 'rest-123', { name: 'Group' });

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.create('customer-123', 'rest-123', { name: 'Group' })).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.create('user-123', 'nonexistent', { name: 'Group' })).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ConflictException for duplicate name', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.modifierGroup.findFirst.mockResolvedValue({ id: 'existing' });

      await expect(service.create('owner-123', 'rest-123', { name: 'Crust Size' })).rejects.toThrow(
        ConflictException
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated modifier groups with modifiers', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({ id: 'rest-123' });
      prismaService.modifierGroup.findMany.mockResolvedValue([
        {
          id: 'group-1',
          restaurantId: 'rest-123',
          name: 'Crust Size',
          selectionMode: 'SINGLE',
          minSelections: 1,
          maxSelections: 1,
          isRequired: true,
          displayOrder: 0,
          isAvailable: true,
          modifiers: [{ id: 'mod-1', name: 'Thin', priceAdjustment: 0 }],
        },
      ]);
      prismaService.modifierGroup.count.mockResolvedValue(1);

      const result = await service.findAll('rest-123', {});

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].modifiers).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findAll('nonexistent', {})).rejects.toThrow(NotFoundException);
    });

    it('should cap limit at 100', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({ id: 'rest-123' });
      prismaService.modifierGroup.findMany.mockResolvedValue([]);
      prismaService.modifierGroup.count.mockResolvedValue(0);

      await service.findAll('rest-123', { limit: 200 });

      expect(prismaService.modifierGroup.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 })
      );
    });

    it('should sort groups by display order', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({ id: 'rest-123' });
      prismaService.modifierGroup.findMany.mockResolvedValue([]);
      prismaService.modifierGroup.count.mockResolvedValue(0);

      await service.findAll('rest-123', {});

      expect(prismaService.modifierGroup.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
        })
      );
    });
  });

  describe('findOne', () => {
    it('should return modifier group with modifiers', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
        selectionMode: 'SINGLE',
        minSelections: 0,
        maxSelections: 1,
        isRequired: false,
        displayOrder: 0,
        isAvailable: true,
        modifiers: [{ id: 'mod-1', name: 'Thin', priceAdjustment: 0, isAvailable: true }],
      });

      const result = await service.findOne('rest-123', 'group-1');

      expect(result.success).toBe(true);
      expect(result.data.modifiers).toHaveLength(1);
    });

    it('should throw NotFoundException when group does not exist', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue(null);

      await expect(service.findOne('rest-123', 'nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for different restaurant', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'other-rest',
      });

      await expect(service.findOne('rest-123', 'group-1')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('update', () => {
    it('should update modifier group for owner', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.modifierGroup.findFirst.mockResolvedValue(null);
      prismaService.modifierGroup.update.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Updated Size',
        selectionMode: 'SINGLE',
        minSelections: 0,
        maxSelections: 1,
        isRequired: false,
        displayOrder: 0,
        isAvailable: true,
      });

      const result = await service.update('owner-123', 'rest-123', 'group-1', {
        name: 'Updated Size',
      });

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(
        service.update('customer-123', 'rest-123', 'group-1', { name: 'New' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when group does not exist', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'nonexistent', { name: 'New' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException when name already taken', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Old Name',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.modifierGroup.findFirst.mockResolvedValue({ id: 'other' });

      await expect(
        service.update('owner-123', 'rest-123', 'group-1', { name: 'New Name' })
      ).rejects.toThrow(ConflictException);
    });

    it('should throw BadRequestException when minSelections > maxSelections', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.modifierGroup.findFirst.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'group-1', { minSelections: 5, maxSelections: 2 })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when no valid fields to update', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
        name: 'Crust Size',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });

      await expect(service.update('owner-123', 'rest-123', 'group-1', {})).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('remove', () => {
    it('should delete modifier group for owner', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.modifierGroup.delete.mockResolvedValue({} as any);

      const result = await service.remove('owner-123', 'rest-123', 'group-1');

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue({
        id: 'group-1',
        restaurantId: 'rest-123',
      });
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.remove('customer-123', 'rest-123', 'group-1')).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when group does not exist', async () => {
      prismaService.modifierGroup.findUnique.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'rest-123', 'nonexistent')).rejects.toThrow(
        NotFoundException
      );
    });
  });
});
