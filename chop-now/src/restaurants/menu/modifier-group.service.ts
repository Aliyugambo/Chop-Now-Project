import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateModifierGroupDto, UpdateModifierGroupDto } from './dto';

@Injectable()
export class ModifierGroupService {
  private readonly logger = new Logger(ModifierGroupService.name);

  constructor(private readonly prismaService: PrismaService) {}

  private formatGroup(group: any) {
    return {
      id: group.id,
      restaurantId: group.restaurantId,
      name: group.name,
      description: group.description,
      selectionMode: group.selectionMode,
      minSelections: group.minSelections,
      maxSelections: group.maxSelections,
      isRequired: group.isRequired,
      displayOrder: group.displayOrder,
      isAvailable: group.isAvailable,
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
    };
  }

  private formatGroupWithModifiers(group: any) {
    return {
      ...this.formatGroup(group),
      modifiers: group.modifiers?.map((m: any) => ({
        id: m.id,
        modifierGroupId: m.modifierGroupId,
        name: m.name,
        description: m.description,
        priceAdjustment: m.priceAdjustment,
        imageUrl: m.imageUrl,
        isAvailable: m.isAvailable,
        displayOrder: m.displayOrder,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
      })),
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

  async create(userId: string, restaurantId: string, dto: CreateModifierGroupDto) {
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
        throw new ForbiddenException(
          'You do not have permission to create modifier groups for this restaurant'
        );
      }
    }

    const existing = await this.prismaService.modifierGroup.findFirst({
      where: { restaurantId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException(
        'A modifier group with this name already exists for this restaurant'
      );
    }

    const group = await this.prismaService.modifierGroup.create({
      data: {
        restaurantId,
        name: dto.name,
        description: dto.description,
        selectionMode: (dto.selectionMode ?? 'SINGLE') as any,
        minSelections: dto.minSelections ?? 0,
        maxSelections: dto.maxSelections ?? 1,
        isRequired: dto.isRequired ?? false,
        displayOrder: dto.displayOrder ?? 0,
        isAvailable: dto.isAvailable ?? true,
      },
    });

    this.logger.log(`Modifier group ${group.name} created for restaurant ${restaurantId}`);

    return {
      success: true,
      message: 'Modifier group created successfully',
      data: this.formatGroup(group),
    };
  }

  async findAll(restaurantId: string, query: { page?: number; limit?: number }) {
    const restaurant = await this.prismaService.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const page = query.page ?? 1;
    const requestedLimit = query.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }
    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;

    const where = { restaurantId };

    const [groups, total] = await Promise.all([
      this.prismaService.modifierGroup.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
        include: { modifiers: { orderBy: { displayOrder: 'asc' } } },
      }),
      this.prismaService.modifierGroup.count({ where }),
    ]);

    return {
      success: true,
      message: 'Modifier groups retrieved successfully',
      data: groups.map((g) => this.formatGroupWithModifiers(g)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(restaurantId: string, groupId: string) {
    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: groupId },
      include: { modifiers: { orderBy: { displayOrder: 'asc' } } },
    });

    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }

    if (group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    return {
      success: true,
      message: 'Modifier group retrieved successfully',
      data: this.formatGroupWithModifiers(group),
    };
  }

  async update(userId: string, restaurantId: string, groupId: string, dto: UpdateModifierGroupDto) {
    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: groupId },
      select: { id: true, restaurantId: true, name: true },
    });

    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }

    if (group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkPermission(restaurantId, userId);

    if (dto.name && dto.name !== group.name) {
      const existing = await this.prismaService.modifierGroup.findFirst({
        where: { restaurantId, name: dto.name, id: { not: groupId } },
      });

      if (existing) {
        throw new ConflictException('A modifier group with this name already exists');
      }
    }

    if (dto.minSelections !== undefined && dto.maxSelections !== undefined) {
      if (dto.minSelections > dto.maxSelections) {
        throw new BadRequestException('minSelections cannot be greater than maxSelections');
      }
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const updateData: Record<string, any> = { ...dto };

    if (dto.selectionMode) {
      updateData.selectionMode = dto.selectionMode as any;
    }

    const updated = await this.prismaService.modifierGroup.update({
      where: { id: groupId },
      data: updateData,
    });

    return {
      success: true,
      message: 'Modifier group updated successfully',
      data: this.formatGroup(updated),
    };
  }

  async remove(userId: string, restaurantId: string, groupId: string) {
    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: groupId },
      select: { id: true, restaurantId: true },
    });

    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }

    if (group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkPermission(restaurantId, userId);

    await this.prismaService.modifierGroup.delete({
      where: { id: groupId },
    });

    return {
      success: true,
      message: 'Modifier group deleted successfully',
    };
  }
}
