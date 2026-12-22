import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateMenuCategoryDto, UpdateMenuCategoryDto } from './dto';

@Injectable()
export class MenuCategoryService {
  private readonly logger = new Logger(MenuCategoryService.name);

  constructor(private readonly prismaService: PrismaService) {}

  private formatCategory(category: any) {
    return {
      id: category.id,
      menuId: category.menuId,
      name: category.name,
      description: category.description,
      imageUrl: category.imageUrl,
      displayOrder: category.displayOrder,
      isAvailable: category.isAvailable,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }

  private async checkPermission(restaurantId: string, userId: string) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, ownerId: true },
    });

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

  async create(userId: string, menuId: string, dto: CreateMenuCategoryDto) {
    const menu = await this.prismaService.menu.findUnique({
      where: { id: menuId },
      include: { restaurant: { select: { id: true, ownerId: true } } },
    });

    if (!menu) {
      throw new NotFoundException('Menu not found');
    }

    await this.checkPermission(menu.restaurantId, userId);

    const existingCategory = await this.prismaService.menuCategory.findFirst({
      where: { menuId, name: dto.name },
    });

    if (existingCategory) {
      throw new ConflictException('A category with this name already exists for this menu');
    }

    const category = await this.prismaService.menuCategory.create({
      data: {
        menuId,
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        displayOrder: dto.displayOrder ?? 0,
      },
    });

    this.logger.log(`Menu category ${category.name} created for menu ${menuId}`);

    return {
      success: true,
      message: 'Menu category created successfully',
      data: this.formatCategory(category),
    };
  }

  async findAll(restaurantId: string, menuId: string) {
    const menu = await this.prismaService.menu.findUnique({
      where: { id: menuId, restaurantId },
      select: { id: true },
    });

    if (!menu) {
      throw new NotFoundException('Menu not found or does not belong to this restaurant');
    }

    const categories = await this.prismaService.menuCategory.findMany({
      where: { menuId },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return {
      success: true,
      message: 'Menu categories retrieved successfully',
      data: categories.map((c) => this.formatCategory(c)),
    };
  }

  async findOne(restaurantId: string, categoryId: string) {
    const category = await this.prismaService.menuCategory.findUnique({
      where: { id: categoryId },
      include: {
        menu: {
          select: { id: true, restaurantId: true, name: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Menu category not found');
    }

    if (category.menu.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    return {
      success: true,
      message: 'Menu category retrieved successfully',
      data: this.formatCategory(category),
    };
  }

  async update(
    userId: string,
    restaurantId: string,
    categoryId: string,
    dto: UpdateMenuCategoryDto
  ) {
    const category = await this.prismaService.menuCategory.findUnique({
      where: { id: categoryId },
      include: {
        menu: {
          select: { id: true, restaurantId: true, name: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Menu category not found');
    }

    if (category.menu.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkPermission(restaurantId, userId);

    if (dto.name && dto.name !== category.name) {
      const existing = await this.prismaService.menuCategory.findFirst({
        where: { menuId: category.menuId, name: dto.name, id: { not: categoryId } },
      });

      if (existing) {
        throw new ConflictException('A category with this name already exists');
      }
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const updated = await this.prismaService.menuCategory.update({
      where: { id: categoryId },
      data: dto,
    });

    return {
      success: true,
      message: 'Menu category updated successfully',
      data: this.formatCategory(updated),
    };
  }

  async remove(userId: string, restaurantId: string, categoryId: string) {
    const category = await this.prismaService.menuCategory.findUnique({
      where: { id: categoryId },
      include: {
        menu: {
          select: { id: true, restaurantId: true, name: true },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Menu category not found');
    }

    if (category.menu.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkPermission(restaurantId, userId);

    await this.prismaService.menuCategory.delete({
      where: { id: categoryId },
    });

    return {
      success: true,
      message: 'Menu category deleted successfully',
    };
  }
}
