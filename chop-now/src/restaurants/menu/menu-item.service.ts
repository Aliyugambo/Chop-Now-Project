import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateMenuItemDto, UpdateMenuItemDto, MenuItemWithModifiersResponseDto } from './dto';

interface ModifierSelection {
  modifierGroupId: string;
  modifierIds: string[];
}

@Injectable()
export class MenuItemService {
  private readonly logger = new Logger(MenuItemService.name);

  constructor(private readonly prismaService: PrismaService) {}

  private formatItem(item: any, includeModifiers = false): any {
    const base = {
      id: item.id,
      menuId: item.menuId,
      menuCategoryId: item.menuCategoryId,
      name: item.name,
      description: item.description,
      price: item.price,
      imageUrl: item.imageUrl,
      status: item.status,
      isPopular: item.isPopular,
      displayOrder: item.displayOrder,
      isAvailable: item.isAvailable,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };

    if (includeModifiers && item.modifierGroups) {
      return {
        ...base,
        modifierGroups: item.modifierGroups.map((mg: any) => ({
          modifierGroupId: mg.modifierGroup.id,
          name: mg.modifierGroup.name,
          selectionMode: mg.modifierGroup.selectionMode,
          minSelections: mg.modifierGroup.minSelections,
          maxSelections: mg.modifierGroup.maxSelections,
          isRequired: mg.modifierGroup.isRequired,
          modifiers: mg.modifierGroup.modifiers.map((m: any) => ({
            id: m.id,
            name: m.name,
            description: m.description,
            priceAdjustment: m.priceAdjustment,
            imageUrl: m.imageUrl,
            isAvailable: m.isAvailable,
            displayOrder: m.displayOrder,
          })),
        })),
      };
    }

    return base;
  }

  async create(userId: string, restaurantId: string, categoryId: string, dto: CreateMenuItemDto) {
    const category = await this.prismaService.menuCategory.findUnique({
      where: { id: categoryId },
      include: {
        menu: {
          select: {
            id: true,
            restaurantId: true,
            name: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Menu category not found');
    }

    if (category.menu.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    if (dto.menuCategoryId && dto.menuCategoryId !== categoryId) {
      const newCategory = await this.prismaService.menuCategory.findUnique({
        where: { id: dto.menuCategoryId },
        include: { menu: { select: { id: true } } },
      });

      if (!newCategory) {
        throw new NotFoundException('Target category not found');
      }

      if (newCategory.menu.id !== category.menuId) {
        throw new BadRequestException('Target category does not belong to the same menu');
      }
    }

    const existingItem = await this.prismaService.menuItem.findFirst({
      where: {
        restaurantId,
        menuCategoryId: dto.menuCategoryId ?? categoryId,
        name: dto.name,
      },
    });

    if (existingItem) {
      throw new ConflictException('An item with this name already exists in this category');
    }

    const item = await this.prismaService.menuItem.create({
      data: {
        restaurantId,
        menuId: category.menuId,
        menuCategoryId: dto.menuCategoryId ?? categoryId,
        name: dto.name,
        description: dto.description,
        price: dto.price,
        imageUrl: dto.imageUrl,
        status: (dto.status ?? 'AVAILABLE') as any,
        isPopular: dto.isPopular ?? false,
        displayOrder: dto.displayOrder ?? 0,
        isAvailable: dto.isAvailable ?? true,
      },
    });

    return {
      success: true,
      message: 'Menu item created successfully',
      data: this.formatItem(item),
    };
  }

  async findAll(
    restaurantId: string,
    categoryId: string,
    query: { page?: number; limit?: number }
  ) {
    const category = await this.prismaService.menuCategory.findUnique({
      where: { id: categoryId },
      include: { menu: { select: { restaurantId: true } } },
    });

    if (!category) {
      throw new NotFoundException('Menu category not found');
    }

    if (category.menu.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    const page = query.page ?? 1;
    const requestedLimit = query.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }
    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;

    const where = {
      menuCategoryId: categoryId,
      restaurantId,
    };

    const [items, total] = await Promise.all([
      this.prismaService.menuItem.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prismaService.menuItem.count({ where }),
    ]);

    return {
      success: true,
      message: 'Menu items retrieved successfully',
      data: items.map((item) => this.formatItem(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(restaurantId: string, itemId: string) {
    const item = await this.prismaService.menuItem.findUnique({
      where: { id: itemId },
      include: {
        modifierGroups: {
          include: {
            modifierGroup: {
              include: {
                modifiers: {
                  orderBy: { displayOrder: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    if (item.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    return {
      success: true,
      message: 'Menu item retrieved successfully',
      data: this.formatItem(item, true) as MenuItemWithModifiersResponseDto,
    };
  }

  async update(userId: string, restaurantId: string, itemId: string, dto: UpdateMenuItemDto) {
    const item = await this.prismaService.menuItem.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        restaurantId: true,
        menuCategoryId: true,
        name: true,
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    if (item.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    if (dto.menuCategoryId && dto.menuCategoryId !== item.menuCategoryId) {
      const newCategory = await this.prismaService.menuCategory.findUnique({
        where: { id: dto.menuCategoryId },
        include: { menu: { select: { restaurantId: true } } },
      });

      if (!newCategory) {
        throw new NotFoundException('Target category not found');
      }

      if (newCategory.menu.restaurantId !== restaurantId) {
        throw new ForbiddenException('Target category does not belong to your restaurant');
      }
    }

    if (dto.name && dto.name !== item.name) {
      const existing = await this.prismaService.menuItem.findFirst({
        where: {
          restaurantId,
          name: dto.name,
          id: { not: itemId },
        },
      });

      if (existing) {
        throw new ConflictException('An item with this name already exists');
      }
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const updated = await this.prismaService.menuItem.update({
      where: { id: itemId },
      data: {
        ...dto,
        status: dto.status ? (dto.status as any) : undefined,
      },
    });

    return {
      success: true,
      message: 'Menu item updated successfully',
      data: this.formatItem(updated),
    };
  }

  async remove(userId: string, restaurantId: string, itemId: string) {
    const item = await this.prismaService.menuItem.findUnique({
      where: { id: itemId },
      select: { id: true, restaurantId: true },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    if (item.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.prismaService.menuItem.delete({
      where: { id: itemId },
    });

    return {
      success: true,
      message: 'Menu item deleted successfully',
    };
  }

  async assignModifierGroup(restaurantId: string, itemId: string, modifierGroupId: string) {
    const item = await this.prismaService.menuItem.findUnique({
      where: { id: itemId },
      select: { id: true, restaurantId: true },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    if (item.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    const modifierGroup = await this.prismaService.modifierGroup.findUnique({
      where: { id: modifierGroupId },
      select: { id: true, restaurantId: true },
    });

    if (!modifierGroup) {
      throw new NotFoundException('Modifier group not found');
    }

    if (modifierGroup.restaurantId !== restaurantId) {
      throw new ForbiddenException('Modifier group does not belong to this restaurant');
    }

    const existing = await this.prismaService.menuItemModifierGroup.findUnique({
      where: {
        menuItemId_modifierGroupId: {
          menuItemId: itemId,
          modifierGroupId: modifierGroupId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Modifier group is already assigned to this item');
    }

    await this.prismaService.menuItemModifierGroup.create({
      data: {
        menuItemId: itemId,
        modifierGroupId: modifierGroupId,
      },
    });

    return {
      success: true,
      message: 'Modifier group assigned to menu item successfully',
    };
  }

  async calculatePrice(restaurantId: string, itemId: string, selections: ModifierSelection[]) {
    const item = await this.prismaService.menuItem.findUnique({
      where: { id: itemId },
      include: {
        modifierGroups: {
          include: {
            modifierGroup: {
              include: {
                modifiers: true,
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    if (item.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    if (item.status !== 'AVAILABLE' || !item.isAvailable) {
      throw new BadRequestException('This menu item is currently unavailable');
    }

    const modifierGroupMap = new Map<string, any>();
    for (const mg of item.modifierGroups) {
      modifierGroupMap.set(mg.modifierGroupId, mg.modifierGroup);
    }

    let totalPrice = item.price;
    let hasModifierSelection = false;

    for (const selection of selections) {
      const group = modifierGroupMap.get(selection.modifierGroupId);

      if (!group) {
        throw new BadRequestException(
          `Modifier group ${selection.modifierGroupId} is not associated with this item`
        );
      }

      if (!group.isAvailable) {
        throw new BadRequestException(`Modifier group "${group.name}" is not available`);
      }

      const selectedModifiers = group.modifiers.filter(
        (m: any) => selection.modifierIds.includes(m.id) && m.isAvailable
      );

      if (selectedModifiers.length !== selection.modifierIds.length) {
        throw new BadRequestException(
          `One or more selected modifiers are not available or invalid`
        );
      }

      if (group.isRequired && selectedModifiers.length === 0) {
        throw new BadRequestException(
          `Modifier group "${group.name}" is required and must have at least ${group.minSelections} selection(s)`
        );
      }

      if (selectedModifiers.length < group.minSelections) {
        throw new BadRequestException(
          `Modifier group "${group.name}" requires a minimum of ${group.minSelections} selection(s)`
        );
      }

      if (selectedModifiers.length > group.maxSelections) {
        throw new BadRequestException(
          `Modifier group "${group.name}" allows a maximum of ${group.maxSelections} selection(s)`
        );
      }

      for (const modifier of selectedModifiers) {
        totalPrice += modifier.priceAdjustment;
      }

      hasModifierSelection = true;
    }

    return {
      success: true,
      message: 'Price calculated successfully',
      data: {
        basePrice: item.price,
        totalPrice: parseFloat(totalPrice.toFixed(2)),
        modifiersTotal: parseFloat((totalPrice - item.price).toFixed(2)),
        hasModifiers: hasModifierSelection,
        itemId: item.id,
        itemName: item.name,
      },
    };
  }
}
