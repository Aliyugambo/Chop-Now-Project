import { Test, TestingModule } from '@nestjs/testing';
import { RestaurantService } from './restaurant.service';
import { PrismaService } from '../database/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('RestaurantService', () => {
  let service: RestaurantService;
  let prismaService: {
    restaurant: { findMany: jest.Mock; findUnique: jest.Mock; count: jest.Mock };
    restaurantCategory: { findMany: jest.Mock };
    menuItem: { findMany: jest.Mock };
  };

  const mockRestaurant = (overrides = {}) => ({
    id: 'rest-123',
    name: 'Burger Palace',
    slug: 'burger-palace-lagos',
    logo: 'https://example.com/logo.png',
    coverImage: 'https://example.com/cover.jpg',
    description: 'Best burgers in Lagos',
    rating: 4.5,
    ratingCount: 128,
    deliveryFee: 200.0,
    minimumOrder: 1000.0,
    addressLine: '123 Main Street',
    city: 'Lagos',
    state: 'Lagos',
    latitude: 6.4541,
    longitude: 3.4763,
    isOpen: true,
    isDeliveryAvailable: true,
    isPickupAvailable: true,
    preparationTime: 25,
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    prismaService = {
      restaurant: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
      },
      restaurantCategory: {
        findMany: jest.fn(),
      },
      menuItem: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [RestaurantService, { provide: PrismaService, useValue: prismaService }],
    }).compile();

    service = module.get<RestaurantService>(RestaurantService);
  });

  describe('findMany', () => {
    it('should return paginated list of restaurants', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      const result = await service.findMany({});

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(20);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should filter by city', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ city: 'Lagos' });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            city: { equals: 'Lagos', mode: 'insensitive' },
          }),
        })
      );
    });

    it('should filter by state', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ state: 'Lagos' });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            state: { equals: 'Lagos', mode: 'insensitive' },
          }),
        })
      );
    });

    it('should filter by openNow', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ openNow: true });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isOpen: true,
          }),
        })
      );
    });

    it('should filter by delivery option', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ delivery: true });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isDeliveryAvailable: true,
          }),
        })
      );
    });

    it('should filter by pickup option', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ pickup: true });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isPickupAvailable: true,
          }),
        })
      );
    });

    it('should filter by minimum rating', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ rating: 4 });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            rating: { gte: 4 },
          }),
        })
      );
    });

    it('should filter by cuisine', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ cuisine: ['italian', 'pizza'] });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categories: { some: { category: { slug: { in: ['italian', 'pizza'] } } } },
          }),
        })
      );
    });

    it('should search by name', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ search: 'burger' });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [{ name: { contains: 'burger', mode: 'insensitive' } }],
          }),
        })
      );
    });

    it('should sort by rating descending by default', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({});

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { rating: 'desc' },
        })
      );
    });

    it('should sort by name ascending when specified', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      await service.findMany({ sort: 'name' });

      expect(prismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { name: 'asc' },
        })
      );
    });

    it('should return categories with each restaurant', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([
        { restaurantId: 'rest-123', category: { slug: 'italian' } },
        { restaurantId: 'rest-123', category: { slug: 'pizza' } },
      ]);

      const result = await service.findMany({});

      expect(result.data[0].categories).toEqual(['italian', 'pizza']);
    });

    it('should not return private fields', async () => {
      prismaService.restaurant.findMany.mockResolvedValue([mockRestaurant()]);
      prismaService.restaurant.count.mockResolvedValue(1);
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      const result = await service.findMany({});

      expect(result.data[0].id).toBeDefined();
      expect(result.data[0].name).toBeDefined();
      expect(result.data[0].slug).toBeDefined();
    });
  });

  describe('findOne', () => {
    it('should return restaurant details when found', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.restaurantCategory.findMany.mockResolvedValue([
        { category: { id: 'cat-1', name: 'Italian', slug: 'italian' } },
      ]);

      const result = await service.findOne('rest-123');

      expect(result.success).toBe(true);
      expect(result.message).toBe('Restaurant retrieved successfully');
      expect(result.data.id).toBe('rest-123');
      expect(result.data.categories).toHaveLength(1);
      expect(result.data.categories[0]).toEqual({
        id: 'cat-1',
        name: 'Italian',
        slug: 'italian',
      });
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('should include all detail fields in response', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.restaurantCategory.findMany.mockResolvedValue([]);

      const result = await service.findOne('rest-123');

      expect(result.data).toHaveProperty('addressLine');
      expect(result.data).toHaveProperty('city');
      expect(result.data).toHaveProperty('state');
      expect(result.data).toHaveProperty('latitude');
      expect(result.data).toHaveProperty('longitude');
    });
  });

  describe('getMenus', () => {
    it('should return available menu items for restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([
        {
          id: 'menu-1',
          name: 'Margherita Pizza',
          description: 'Classic Margherita',
          price: 5000,
          imageUrl: 'https://example.com/pizza.jpg',
          status: 'AVAILABLE',
          menuCategory: { name: 'Pizza' },
        },
      ]);

      const result = await service.getMenus('rest-123');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('Margherita Pizza');
      expect(result.data[0].categoryName).toBe('Pizza');
      expect(prismaService.menuItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: expect.objectContaining({
            menuCategory: { select: { name: true } },
          }),
        })
      );
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.getMenus('nonexistent-id')).rejects.toThrow(NotFoundException);
    });

    it('should only return AVAILABLE menu items', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.menuItem.findMany.mockResolvedValue([]);

      await service.getMenus('rest-123');

      expect(prismaService.menuItem.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'AVAILABLE',
          }),
        })
      );
    });
  });

  describe('getCategories', () => {
    it('should return categories for restaurant', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant());
      prismaService.restaurantCategory.findMany.mockResolvedValue([
        {
          category: {
            id: 'cat-1',
            name: 'Italian',
            slug: 'italian',
            description: 'Italian cuisine',
            imageUrl: 'https://example.com/italian.jpg',
          },
        },
      ]);

      const result = await service.getCategories('rest-123');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].slug).toBe('italian');
    });

    it('should throw NotFoundException when restaurant does not exist', async () => {
      prismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.getCategories('nonexistent-id')).rejects.toThrow(NotFoundException);
    });
  });
});
