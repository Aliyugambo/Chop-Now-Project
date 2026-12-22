import { Test, TestingModule } from '@nestjs/testing';
import { RestaurantManagementService } from './restaurant-management.service';
import { PrismaService } from '../../database/prisma.service';
import { NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';

describe('RestaurantManagementService', () => {
  let service: RestaurantManagementService;
  let prismaService: {
    restaurant: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    user: { findUnique: jest.Mock };
    restaurantStatusHistory: { create: jest.Mock };
    session: { deleteMany: jest.Mock };
  };

  const mockRestaurant = (overrides = {}) => ({
    id: 'rest-123',
    name: 'Burger Palace',
    slug: 'burger-palace-lagos',
    description: 'Best burgers in Lagos',
    logo: 'https://example.com/logo.png',
    coverImage: 'https://example.com/cover.jpg',
    phone: '+2348012345678',
    email: 'info@burgerpalace.com',
    addressLine: '123 Main Street, Lekki Phase 1',
    city: 'Lagos',
    state: 'Lagos',
    latitude: 6.4541,
    longitude: 3.4763,
    deliveryFee: 200.0,
    minimumOrder: 1000.0,
    preparationTime: 25,
    isDeliveryAvailable: true,
    isPickupAvailable: true,
    isOpen: true,
    status: 'ACTIVE',
    ownerId: 'owner-123',
    rating: 4.5,
    ratingCount: 128,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      restaurant: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
      restaurantStatusHistory: {
        create: jest.fn(),
      },
      session: {
        deleteMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [RestaurantManagementService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<RestaurantManagementService>(RestaurantManagementService);
  });

  describe('create', () => {
    it('should create restaurant successfully as PENDING status', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);
      prismaService.restaurant.create.mockResolvedValue(mockRestaurant({ status: 'PENDING' }));
      prismaService.restaurantStatusHistory.create.mockResolvedValue({});

      const result = await service.create('owner-123', {
        name: 'Burger Palace',
        slug: 'burger-palace-lagos',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Restaurant created successfully. Pending approval.');
      expect(prismaService.restaurant.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Burger Palace',
            ownerId: 'owner-123',
            status: 'PENDING',
          }),
        })
      );
      expect(prismaService.restaurantStatusHistory.create).toHaveBeenCalled();
    });

    it('should throw ConflictException for duplicate slug', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());

      await expect(
        service.create('owner-123', {
          name: 'Burger Palace',
          slug: 'burger-palace-lagos',
          addressLine: '123 Main Street',
          city: 'Lagos',
          state: 'Lagos',
        })
      ).rejects.toThrow(ConflictException);
    });

    it('should set default values for optional fields', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);
      prismaService.restaurant.create.mockResolvedValue(mockRestaurant());
      prismaService.restaurantStatusHistory.create.mockResolvedValue({});

      await service.create('owner-123', {
        name: 'Burger Palace',
        slug: 'burger-palace-lagos',
        addressLine: '123 Main Street',
        city: 'Lagos',
        state: 'Lagos',
      });

      expect(prismaService.restaurant.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deliveryFee: 0,
            minimumOrder: 0,
            preparationTime: 30,
            isDeliveryAvailable: false,
            isPickupAvailable: false,
          }),
        })
      );
    });
  });

  describe('findOne', () => {
    it('should return restaurant when owner requests their own', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());

      const result = await service.findOne('owner-123', 'rest-123');

      expect(result.success).toBe(true);
      expect(result.data.id).toBe('rest-123');
    });

    describe('findMine', () => {
      it('should list only the current restaurant owner restaurants', async () => {
        prismaService.user.findUnique.mockResolvedValue({ role: 'RESTAURANT_OWNER' });
        prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);

        const result = await service.findMine('owner-123');

        expect(prismaService.restaurant.findMany).toHaveBeenCalledWith({
          where: {
            ownerId: 'owner-123',
            status: { not: 'DELETED' },
          },
          orderBy: { createdAt: 'desc' },
        });
        expect(result.data).toHaveLength(1);
        expect(result.data[0].id).toBe('rest-123');
      });

      it('should list all restaurants for admins', async () => {
        prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
        prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);

        await service.findMine('admin-123');

        expect(prismaService.restaurant.findMany).toHaveBeenCalledWith({
          where: { status: { not: 'DELETED' } },
          orderBy: { createdAt: 'desc' },
        });
      });

      it('should reject a missing user', async () => {
        prismaService.user.findUnique.mockResolvedValue(null);

        await expect(service.findMine('missing-user')).rejects.toThrow(NotFoundException);
        expect(prismaService.restaurant.findMany).not.toHaveBeenCalled();
      });
    });

    it('should allow admin to access any restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });

      const result = await service.findOne('admin-123', 'rest-123');

      expect(result.success).toBe(true);
    });

    it('should allow super admin to access any restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'SUPER_ADMIN' });

      const result = await service.findOne('superadmin-123', 'rest-123');

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException when non-owner non-admin requests', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.findOne('customer-123', 'rest-123')).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findOne('owner-123', 'nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('update', () => {
    it('should update restaurant for owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.restaurant.update.mockResolvedValue(mockRestaurant({ name: 'Updated Name' }));

      const result = await service.update('owner-123', 'rest-123', { name: 'Updated Name' });

      expect(result.success).toBe(true);
      expect(result.data.name).toBe('Updated Name');
    });

    it('should throw ForbiddenException when non-owner tries to update', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'OTHER_OWNER' });

      await expect(service.update('other-owner', 'rest-123', { name: 'Hacked' })).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should update slug when changing to a different one', async () => {
      prismaService.restaurant.findUnique
        .mockResolvedValueOnce(mockRestaurant())
        .mockResolvedValueOnce(null);
      prismaService.restaurant.update.mockResolvedValue(mockRestaurant({ slug: 'new-slug' }));

      await service.update('owner-123', 'rest-123', { slug: 'new-slug' });

      expect(prismaService.restaurant.findUnique).toHaveBeenCalledWith({
        where: { slug: 'new-slug' },
      });
    });

    it('should throw ConflictException when new slug is already taken', async () => {
      prismaService.restaurant.findUnique
        .mockResolvedValueOnce(mockRestaurant())
        .mockResolvedValueOnce(mockRestaurant({ id: 'other-rest' }));

      await expect(service.update('owner-123', 'rest-123', { slug: 'taken-slug' })).rejects.toThrow(
        ConflictException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.update('owner-123', 'nonexistent-id', { name: 'New' })).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw ConflictException when no valid fields to update', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());

      await expect(service.update('owner-123', 'rest-123', {})).rejects.toThrow(ConflictException);
    });
  });

  describe('updateStatus', () => {
    it('should update status as admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.restaurant.update.mockResolvedValue(mockRestaurant({ status: 'SUSPENDED' }));
      prismaService.restaurantStatusHistory.create.mockResolvedValue({});

      const result = await service.updateStatus('admin-123', 'rest-123', {
        status: 'SUSPENDED',
        reason: 'Policy violation',
      });

      expect(result.success).toBe(true);
      expect(prismaService.restaurant.update).toHaveBeenCalledWith({
        where: { id: 'rest-123' },
        data: { status: 'SUSPENDED' },
      });
      expect(prismaService.restaurantStatusHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          restaurantId: 'rest-123',
          fromStatus: 'ACTIVE',
          toStatus: 'SUSPENDED',
          changedBy: 'admin-123',
          reason: 'Policy violation',
        }),
      });
    });

    it('should throw ForbiddenException for non-admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'RESTAURANT_OWNER' });

      await expect(
        service.updateStatus('owner-123', 'rest-123', { status: 'SUSPENDED' })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus('admin-123', 'nonexistent-id', { status: 'SUSPENDED' })
      ).rejects.toThrow(NotFoundException);
    });

    it('should return early when status is unchanged', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant({ status: 'ACTIVE' }));
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });

      const result = await service.updateStatus('admin-123', 'rest-123', {
        status: 'ACTIVE',
      });

      expect(result.success).toBe(true);
      expect(prismaService.restaurant.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete restaurant for owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.restaurant.update.mockResolvedValue(mockRestaurant({ status: 'DELETED' }));

      const result = await service.remove('owner-123', 'rest-123');

      expect(result.success).toBe(true);
      expect(prismaService.restaurant.update).toHaveBeenCalledWith({
        where: { id: 'rest-123' },
        data: { status: 'DELETED' },
      });
    });

    it('should allow admin to delete any restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'SUPER_ADMIN' });
      prismaService.restaurant.update.mockResolvedValue(mockRestaurant({ status: 'DELETED' }));

      const result = await service.remove('superadmin-123', 'rest-123');

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException when non-owner tries to delete', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.user.findUnique.mockResolvedValue({ role: 'OTHER_OWNER' });

      await expect(service.remove('other-owner', 'rest-123')).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });
});
