import { Test, TestingModule } from '@nestjs/testing';
import { DeliveryZoneService } from './delivery-zone.service';
import { PrismaService } from '../../database/prisma.service';
import { NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { CreateDeliveryZoneDto } from './dto';

describe('DeliveryZoneService', () => {
  let service: DeliveryZoneService;
  let prismaService: {
    deliveryZone: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    restaurant: {
      findUnique: jest.Mock;
    };
    user: { findUnique: jest.Mock };
  };

  const mockZone = (overrides = {}) => ({
    id: 'zone-123',
    restaurantId: 'rest-123',
    centerLatitude: 6.4541,
    centerLongitude: 3.4763,
    radiusKm: 10,
    deliveryFee: 200.0,
    minimumOrder: 1000.0,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      deliveryZone: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      restaurant: {
        findUnique: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [DeliveryZoneService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<DeliveryZoneService>(DeliveryZoneService);
  });

  describe('findAll', () => {
    it('should return all delivery zones for a restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({ id: 'rest-123' });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({ id: 'zone-1' }),
        mockZone({ id: 'zone-2', centerLatitude: 6.5, centerLongitude: 3.5 }),
      ]);

      const result = await service.findAll('rest-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Delivery zones retrieved successfully');
      expect(result.data).toHaveLength(2);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findAll('nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('should return empty array when no zones configured', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({ id: 'rest-123' });
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      const result = await service.findAll('rest-123');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  describe('create', () => {
    it('should create delivery zone for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.create.mockResolvedValue(mockZone());

      const dto: CreateDeliveryZoneDto = {
        centerLatitude: 6.4541,
        centerLongitude: 3.4763,
        radiusKm: 10,
        deliveryFee: 200,
        minimumOrder: 1000,
      };

      const result = await service.create('owner-123', 'rest-123', dto);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Delivery zone created successfully');
      expect(prismaService.deliveryZone.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            restaurantId: 'rest-123',
            centerLatitude: 6.4541,
            radiusKm: 10,
            deliveryFee: 200,
            minimumOrder: 1000,
            isActive: true,
          }),
        })
      );
    });

    it('should allow admin to create zone for any restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.deliveryZone.create.mockResolvedValue(mockZone());

      const result = await service.create('admin-123', 'rest-123', {
        centerLatitude: 6.4541,
        centerLongitude: 3.4763,
        radiusKm: 10,
      });

      expect(result.success).toBe(true);
    });

    it('should allow super admin to create zone for any restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'SUPER_ADMIN' });
      prismaService.deliveryZone.create.mockResolvedValue(mockZone());

      const result = await service.create('superadmin-123', 'rest-123', {
        centerLatitude: 6.4541,
        centerLongitude: 3.4763,
        radiusKm: 10,
      });

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner non-admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(
        service.create('customer-123', 'rest-123', {
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
        })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.create('user-123', 'nonexistent-id', {
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('should set default values for optional fields', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.create.mockResolvedValue(mockZone());

      const result = await service.create('owner-123', 'rest-123', {
        centerLatitude: 6.4541,
        centerLongitude: 3.4763,
        radiusKm: 10,
      });

      expect(prismaService.deliveryZone.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deliveryFee: 0,
            minimumOrder: 0,
            isActive: true,
          }),
        })
      );
    });
  });

  describe('update', () => {
    it('should update delivery zone for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(mockZone());
      prismaService.deliveryZone.update.mockResolvedValue(
        mockZone({ radiusKm: 15, deliveryFee: 300 })
      );

      const result = await service.update('owner-123', 'rest-123', 'zone-123', {
        radiusKm: 15,
        deliveryFee: 300,
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe('Delivery zone updated successfully');
      expect(prismaService.deliveryZone.update).toHaveBeenCalledWith({
        where: { id: 'zone-123' },
        data: { radiusKm: 15, deliveryFee: 300 },
      });
    });

    it('should throw ForbiddenException for non-owner non-admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(
        service.update('customer-123', 'rest-123', 'zone-123', { radiusKm: 15 })
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'nonexistent-id', 'zone-123', { radiusKm: 15 })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when zone does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(null);

      await expect(
        service.update('owner-123', 'rest-123', 'nonexistent-zone', { radiusKm: 15 })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when zone belongs to different restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(
        mockZone({ restaurantId: 'other-rest' })
      );

      await expect(
        service.update('owner-123', 'rest-123', 'zone-123', { radiusKm: 15 })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when no valid fields to update', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(mockZone());

      await expect(service.update('owner-123', 'rest-123', 'zone-123', {})).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('remove', () => {
    it('should delete delivery zone for restaurant owner', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(mockZone());
      prismaService.deliveryZone.delete.mockResolvedValue({} as any);

      const result = await service.remove('owner-123', 'rest-123', 'zone-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Delivery zone deleted successfully');
      expect(prismaService.deliveryZone.delete).toHaveBeenCalledWith({
        where: { id: 'zone-123' },
      });
    });

    it('should allow admin to delete any zone', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
      prismaService.deliveryZone.findUnique.mockResolvedValue(mockZone());
      prismaService.deliveryZone.delete.mockResolvedValue({} as any);

      const result = await service.remove('admin-123', 'rest-123', 'zone-123');

      expect(result.success).toBe(true);
    });

    it('should throw ForbiddenException for non-owner non-admin', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.user.findUnique.mockResolvedValue({ role: 'CUSTOMER' });

      await expect(service.remove('customer-123', 'rest-123', 'zone-123')).rejects.toThrow(
        ForbiddenException
      );
    });

    it('should throw NotFoundException when zone does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        ownerId: 'owner-123',
      });
      prismaService.deliveryZone.findUnique.mockResolvedValue(null);

      await expect(service.remove('owner-123', 'rest-123', 'nonexistent-zone')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('calculateDeliveryFee', () => {
    const EARTH_RADIUS_KM = 6371;
    const degPerKm = 180 / (Math.PI * EARTH_RADIUS_KM);

    it('should calculate delivery fee when customer is within zone', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
          deliveryFee: 200,
          minimumOrder: 1000,
        }),
      ]);

      const result = await service.calculateDeliveryFee('rest-123', 6.455, 3.477);

      expect(result.success).toBe(true);
      expect(result.data.deliveryFee).toBe(200);
      expect(result.data.minimumOrder).toBe(1000);
      expect(result.data.isWithinZone).toBe(true);
      expect(result.data.zoneId).toBe('zone-123');
    });

    it('should return distance in km within zone', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
        }),
      ]);

      const result = await service.calculateDeliveryFee('rest-123', 6.46, 3.48);

      expect(result.data.distanceKm).toBeGreaterThan(0);
      expect(result.data.isWithinZone).toBe(true);
    });

    it('should throw BadRequestException when customer is outside zone', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 5,
        }),
      ]);

      await expect(service.calculateDeliveryFee('rest-123', 7.0, 4.0)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.calculateDeliveryFee('nonexistent-id', 6.4541, 3.4763)).rejects.toThrow(
        NotFoundException
      );
    });

    it('should throw BadRequestException when delivery is not available', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: false,
      });

      await expect(service.calculateDeliveryFee('rest-123', 6.4541, 3.4763)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw BadRequestException when no active zones configured', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([]);

      await expect(service.calculateDeliveryFee('rest-123', 6.4541, 3.4763)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should ignore inactive zones when calculating delivery fee', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({
          id: 'inactive-zone',
          centerLatitude: 6.4541,
          centerLongitude: 3.4763,
          radiusKm: 10,
          isActive: false,
        }),
      ]);

      await expect(service.calculateDeliveryFee('rest-123', 6.455, 3.477)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should pick the closest zone when multiple zones cover the location', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue({
        id: 'rest-123',
        isDeliveryAvailable: true,
      });
      prismaService.deliveryZone.findMany.mockResolvedValue([
        mockZone({
          id: 'far-zone',
          centerLatitude: 6.45,
          centerLongitude: 3.47,
          radiusKm: 15,
          deliveryFee: 500,
        }),
        mockZone({
          id: 'near-zone',
          centerLatitude: 6.454,
          centerLongitude: 3.476,
          radiusKm: 10,
          deliveryFee: 200,
        }),
      ]);

      const result = await service.calculateDeliveryFee('rest-123', 6.4541, 3.4763);

      expect(result.data.zoneId).toBe('near-zone');
      expect(result.data.deliveryFee).toBe(200);
    });

    describe('boundary conditions', () => {
      it('should be within zone when exactly at center (distance = 0)', async () => {
        prismaService.restaurant.findUnique.mockResolvedValue({
          id: 'rest-123',
          isDeliveryAvailable: true,
        });
        prismaService.deliveryZone.findMany.mockResolvedValue([
          mockZone({
            centerLatitude: 6.4541,
            centerLongitude: 3.4763,
            radiusKm: 10,
          }),
        ]);

        const result = await service.calculateDeliveryFee('rest-123', 6.4541, 3.4763);

        expect(result.data.distanceKm).toBeCloseTo(0, 2);
        expect(result.data.isWithinZone).toBe(true);
      });

      it('should be within zone at exact boundary (distance == radius)', async () => {
        const centerLat = 6.0;
        const centerLng = 3.0;
        const radiusKm = 10;
        const latAtBoundary = centerLat + radiusKm * degPerKm;

        prismaService.restaurant.findUnique.mockResolvedValue({
          id: 'rest-123',
          isDeliveryAvailable: true,
        });
        prismaService.deliveryZone.findMany.mockResolvedValue([
          mockZone({
            centerLatitude: centerLat,
            centerLongitude: centerLng,
            radiusKm,
          }),
        ]);

        const result = await service.calculateDeliveryFee('rest-123', latAtBoundary, centerLng);

        expect(result.data.isWithinZone).toBe(true);
        expect(result.data.distanceKm).toBeCloseTo(radiusKm, 1);
      });

      it('should be outside zone when just beyond exact boundary (distance > radius)', async () => {
        const centerLat = 6.0;
        const centerLng = 3.0;
        const radiusKm = 10;
        const latBeyondBoundary = centerLat + (radiusKm + 0.1) * degPerKm;

        prismaService.restaurant.findUnique.mockResolvedValue({
          id: 'rest-123',
          isDeliveryAvailable: true,
        });
        prismaService.deliveryZone.findMany.mockResolvedValue([
          mockZone({
            centerLatitude: centerLat,
            centerLongitude: centerLng,
            radiusKm,
          }),
        ]);

        await expect(
          service.calculateDeliveryFee('rest-123', latBeyondBoundary, centerLng)
        ).rejects.toThrow(BadRequestException);
      });

      it('should handle point exactly at the edge with tiny tolerance', async () => {
        const centerLat = 0;
        const centerLng = 0;
        const radiusKm = 1;
        const latAtBoundary = centerLat + radiusKm * degPerKm;

        prismaService.restaurant.findUnique.mockResolvedValue({
          id: 'rest-123',
          isDeliveryAvailable: true,
        });
        prismaService.deliveryZone.findMany.mockResolvedValue([
          mockZone({
            centerLatitude: centerLat,
            centerLongitude: centerLng,
            radiusKm,
          }),
        ]);

        const result = await service.calculateDeliveryFee('rest-123', latAtBoundary, centerLng);

        expect(result.data.isWithinZone).toBe(true);
      });

      it('should be outside zone when distance is radius + epsilon', async () => {
        const centerLat = 0;
        const centerLng = 0;
        const radiusKm = 1;
        const latBeyondBoundary = centerLat + (radiusKm + 0.01) * degPerKm;

        prismaService.restaurant.findUnique.mockResolvedValue({
          id: 'rest-123',
          isDeliveryAvailable: true,
        });
        prismaService.deliveryZone.findMany.mockResolvedValue([
          mockZone({
            centerLatitude: centerLat,
            centerLongitude: centerLng,
            radiusKm,
          }),
        ]);

        await expect(
          service.calculateDeliveryFee('rest-123', latBeyondBoundary, centerLng)
        ).rejects.toThrow(BadRequestException);
      });
    });
  });
});
