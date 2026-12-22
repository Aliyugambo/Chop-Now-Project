import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateMenuDto, UpdateMenuDto } from './dto';

@Injectable()
export class MenuService {
  private readonly logger = new Logger(MenuService.name);

  constructor(private readonly prismaService: PrismaService) {}

  private formatMenu(menu: any) {
    return {
      id: menu.id,
      restaurantId: menu.restaurantId,
      name: menu.name,
      description: menu.description,
      imageUrl: menu.imageUrl,
      displayOrder: menu.displayOrder,
      status: menu.status,
      isDeliveryOnly: menu.isDeliveryOnly,
      createdAt: menu.createdAt,
      updatedAt: menu.updatedAt,
    };
  }

  private async checkRestaurantAccess(restaurant: any, userId: string) {
    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('You do not have permission to manage this restaurant');
      }
    }
  }

  async create(userId: string, restaurantId: string, dto: CreateMenuDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    await this.checkRestaurantAccess(restaurant, userId);

    const existingMenu = await this.prismaService.menu.findFirst({
      where: {
        restaurantId,
        name: dto.name,
      },
    });

    if (existingMenu) {
      throw new ConflictException('A menu with this name already exists for this restaurant');
    }

    const menu = await this.prismaService.menu.create({
      data: {
        restaurantId,
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        displayOrder: dto.displayOrder ?? 0,
        status: (dto.status ?? 'ACTIVE') as any,
        isDeliveryOnly: dto.isDeliveryOnly ?? false,
      },
    });

    this.logger.log(`Menu ${menu.name} created for restaurant ${restaurantId}`);

    return {
      success: true,
      message: 'Menu created successfully',
      data: this.formatMenu(menu),
    };
  }

  async findAll(userId: string, restaurantId: string, query: { page?: number; limit?: number }) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    await this.checkRestaurantAccess(restaurant, userId);

    const page = query.page ?? 1;
    const requestedLimit = query.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }
    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;

    const where = {
      restaurantId,
      status: { not: 'HIDDEN' as const },
    };

    const [menus, total] = await Promise.all([
      this.prismaService.menu.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prismaService.menu.count({ where }),
    ]);

    return {
      success: true,
      message: 'Menus retrieved successfully',
      data: menus.map((menu) => this.formatMenu(menu)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string, restaurantId: string, menuId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    await this.checkRestaurantAccess(restaurant, userId);

    const menu = await this.prismaService.menu.findFirst({
      where: {
        id: menuId,
        restaurantId,
        status: { not: 'HIDDEN' as const },
      },
      include: {
        categories: {
          where: { isAvailable: true },
          orderBy: { displayOrder: 'asc' },
          include: {
            items: {
              where: { status: 'AVAILABLE', isAvailable: true },
              orderBy: { displayOrder: 'asc' },
            },
          },
        },
      },
    });

    if (!menu) {
      throw new NotFoundException('Menu not found');
    }

    return {
      success: true,
      message: 'Menu retrieved successfully',
      data: this.formatMenu(menu),
    };
  }

  async update(userId: string, restaurantId: string, menuId: string, dto: UpdateMenuDto) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    await this.checkRestaurantAccess(restaurant, userId);

    const existingMenu = await this.prismaService.menu.findFirst({
      where: { id: menuId, restaurantId },
      select: { id: true, name: true },
    });

    if (!existingMenu) {
      throw new NotFoundException('Menu not found');
    }

    if (dto.name && dto.name !== existingMenu.name) {
      const existingByName = await this.prismaService.menu.findFirst({
        where: { restaurantId, name: dto.name, id: { not: menuId } },
      });

      if (existingByName) {
        throw new ConflictException('A menu with this name already exists for this restaurant');
      }
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const updateData: Record<string, any> = {};

    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.imageUrl !== undefined) updateData.imageUrl = dto.imageUrl;
    if (dto.displayOrder !== undefined) updateData.displayOrder = dto.displayOrder;
    if (dto.status !== undefined) updateData.status = dto.status as any;
    if (dto.isDeliveryOnly !== undefined) updateData.isDeliveryOnly = dto.isDeliveryOnly;

    const updatedMenu = await this.prismaService.menu.update({
      where: { id: menuId },
      data: updateData,
    });

    return {
      success: true,
      message: 'Menu updated successfully',
      data: this.formatMenu(updatedMenu),
    };
  }

  async remove(userId: string, restaurantId: string, menuId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

    await this.checkRestaurantAccess(restaurant, userId);

    const existingMenu = await this.prismaService.menu.findFirst({
      where: { id: menuId, restaurantId },
      select: { id: true },
    });

    if (!existingMenu) {
      throw new NotFoundException('Menu not found');
    }

    await this.prismaService.menu.delete({
      where: { id: menuId },
    });

    return {
      success: true,
      message: 'Menu deleted successfully',
    };
  }
}
