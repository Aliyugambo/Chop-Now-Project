import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { RestaurantListQueryDto } from './dto';

@Injectable()
export class RestaurantService {
  private readonly logger = new Logger(RestaurantService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async findMany(query: RestaurantListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {
      status: 'ACTIVE',
    };

    if (query.search) {
      where.OR = [{ name: { contains: query.search, mode: 'insensitive' } }];
    }

    if (query.city) {
      where.city = { equals: query.city, mode: 'insensitive' };
    }

    if (query.state) {
      where.state = { equals: query.state, mode: 'insensitive' };
    }

    if (query.openNow !== undefined) {
      where.isOpen = query.openNow;
    }

    if (query.delivery !== undefined) {
      where.isDeliveryAvailable = query.delivery;
    }

    if (query.pickup !== undefined) {
      where.isPickupAvailable = query.pickup;
    }

    if (query.rating !== undefined) {
      where.rating = { gte: query.rating };
    }

    if (query.cuisine && query.cuisine.length > 0) {
      where.categories = {
        some: {
          category: {
            slug: {
              in: query.cuisine,
            },
          },
        },
      };
    }

    let orderBy: any = { rating: 'desc' };

    if (query.sort) {
      switch (query.sort) {
        case 'rating':
          orderBy = { rating: 'desc' };
          break;
        case 'name':
          orderBy = { name: 'asc' };
          break;
        case 'createdAt':
          orderBy = { createdAt: 'desc' };
          break;
        default:
          orderBy = { rating: 'desc' };
      }
    }

    const [restaurants, total] = await Promise.all([
      this.prismaService.restaurant.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: this.publicRestaurantSelect(),
      }),
      this.prismaService.restaurant.count({ where }),
    ]);

    const restaurantIds = restaurants.map((r) => r.id);

    const categoryRelations = await this.prismaService.restaurantCategory.findMany({
      where: { restaurantId: { in: restaurantIds } },
      select: {
        restaurantId: true,
        category: { select: { slug: true } },
      },
    });

    const categoriesByRestaurant = restaurantIds.reduce(
      (acc, id) => ({ ...acc, [id]: [] }),
      {} as Record<string, string[]>
    );

    for (const rel of categoryRelations) {
      categoriesByRestaurant[rel.restaurantId].push(rel.category.slug);
    }

    const data = restaurants.map((restaurant) => ({
      ...restaurant,
      categories: categoriesByRestaurant[restaurant.id] || [],
    }));

    return {
      success: true,
      message: 'Restaurants retrieved successfully',
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id },
      select: this.publicRestaurantDetailSelect(),
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const categoryRelations = await this.prismaService.restaurantCategory.findMany({
      where: { restaurantId: id },
      select: {
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    const categories = categoryRelations.map((rel) => ({
      id: rel.category.id,
      name: rel.category.name,
      slug: rel.category.slug,
    }));

    return {
      success: true,
      message: 'Restaurant retrieved successfully',
      data: {
        ...restaurant,
        categories,
      },
    };
  }

  async getMenus(restaurantId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const menuItems = await this.prismaService.menuItem.findMany({
      where: {
        restaurantId,
        status: 'AVAILABLE',
      },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        imageUrl: true,
        status: true,
        menuCategory: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      message: 'Menu items retrieved successfully',
      data: menuItems.map(({ menuCategory, ...item }) => ({
        ...item,
        categoryName: menuCategory?.name ?? null,
      })),
    };
  }

  async getCategories(restaurantId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const categoryRelations = await this.prismaService.restaurantCategory.findMany({
      where: { restaurantId },
      select: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
          },
        },
      },
    });

    const categories = categoryRelations.map((rel) => ({
      id: rel.category.id,
      name: rel.category.name,
      slug: rel.category.slug,
      description: rel.category.description,
      imageUrl: rel.category.imageUrl,
    }));

    return {
      success: true,
      message: 'Restaurant categories retrieved successfully',
      data: categories,
    };
  }

  private publicRestaurantSelect() {
    return {
      id: true,
      name: true,
      slug: true,
      logo: true,
      coverImage: true,
      description: true,
      rating: true,
      ratingCount: true,
      deliveryFee: true,
      minimumOrder: true,
      isOpen: true,
      isDeliveryAvailable: true,
      isPickupAvailable: true,
      preparationTime: true,
      createdAt: true,
      updatedAt: true,
    };
  }

  private publicRestaurantDetailSelect() {
    return {
      id: true,
      name: true,
      slug: true,
      logo: true,
      coverImage: true,
      description: true,
      rating: true,
      ratingCount: true,
      deliveryFee: true,
      minimumOrder: true,
      phone: true,
      email: true,
      addressLine: true,
      city: true,
      state: true,
      latitude: true,
      longitude: true,
      isOpen: true,
      isDeliveryAvailable: true,
      isPickupAvailable: true,
      preparationTime: true,
      createdAt: true,
      updatedAt: true,
    };
  }
}
