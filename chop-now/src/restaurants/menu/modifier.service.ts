import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { CreateModifierDto, UpdateModifierDto } from './dto';

@Injectable()
export class ModifierService {
  constructor(private readonly prismaService: PrismaService) {}

  private formatModifier(modifier: any) {
    return {
      id: modifier.id,
      modifierGroupId: modifier.modifierGroupId,
      name: modifier.name,
      description: modifier.description,
      priceAdjustment: modifier.priceAdjustment,
      imageUrl: modifier.imageUrl,
      isAvailable: modifier.isAvailable,
      displayOrder: modifier.displayOrder,
      createdAt: modifier.createdAt,
      updatedAt: modifier.updatedAt,
    };
  }

  private async checkGroupPermission(groupId: string, userId: string) {
    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: groupId },
      include: { restaurant: { select: { ownerId: true } } },
    });

    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }

    if (group.restaurant.ownerId !== userId) {
      const user = await this.prismaService.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });

      if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
        throw new ForbiddenException('You do not have permission to manage this resource');
      }
    }

    return group;
  }

  async create(userId: string, restaurantId: string, groupId: string, dto: CreateModifierDto) {
    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: groupId },
      select: { id: true, restaurantId: true },
    });

    if (!group) {
      throw new NotFoundException('Modifier group not found');
    }

    if (group.restaurantId !== restaurantId) {
      throw new ForbiddenException('Modifier group does not belong to this restaurant');
    }

    await this.checkGroupPermission(groupId, userId);

    const existing = await this.prismaService.modifier.findFirst({
      where: { modifierGroupId: groupId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException('A modifier with this name already exists in this group');
    }

    const modifier = await this.prismaService.modifier.create({
      data: {
        modifierGroupId: groupId,
        name: dto.name,
        description: dto.description,
        priceAdjustment: dto.priceAdjustment ?? 0,
        imageUrl: dto.imageUrl,
        isAvailable: dto.isAvailable ?? true,
        displayOrder: dto.displayOrder ?? 0,
      },
    });

    return {
      success: true,
      message: 'Modifier created successfully',
      data: this.formatModifier(modifier),
    };
  }

  async findAll(restaurantId: string, groupId: string, query: { page?: number; limit?: number }) {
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

    const page = query.page ?? 1;
    const requestedLimit = query.limit ?? 20;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
      throw new BadRequestException('Page and limit must be positive integers');
    }
    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;

    const where = { modifierGroupId: groupId };

    const [modifiers, total] = await Promise.all([
      this.prismaService.modifier.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prismaService.modifier.count({ where }),
    ]);

    return {
      success: true,
      message: 'Modifiers retrieved successfully',
      data: modifiers.map((m) => this.formatModifier(m)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(restaurantId: string, modifierId: string) {
    const modifier = await this.prismaService.modifier.findUnique({
      where: { id: modifierId },
      select: { id: true, modifierGroupId: true, name: true },
    });

    if (!modifier) {
      throw new NotFoundException('Modifier not found');
    }

    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: modifier.modifierGroupId },
      select: { restaurantId: true },
    });

    if (!group || group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    return {
      success: true,
      message: 'Modifier retrieved successfully',
      data: this.formatModifier(modifier),
    };
  }

  async update(userId: string, restaurantId: string, modifierId: string, dto: UpdateModifierDto) {
    const modifier = await this.prismaService.modifier.findUnique({
      where: { id: modifierId },
      select: { id: true, modifierGroupId: true, name: true },
    });

    if (!modifier) {
      throw new NotFoundException('Modifier not found');
    }

    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: modifier.modifierGroupId },
      select: { id: true, restaurantId: true },
    });

    if (!group || group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkGroupPermission(modifier.modifierGroupId, userId);

    if (dto.name && dto.name !== modifier.name) {
      const existing = await this.prismaService.modifier.findFirst({
        where: {
          modifierGroupId: modifier.modifierGroupId,
          name: dto.name,
          id: { not: modifierId },
        },
      });

      if (existing) {
        throw new ConflictException('A modifier with this name already exists in this group');
      }
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    const updated = await this.prismaService.modifier.update({
      where: { id: modifierId },
      data: dto,
    });

    return {
      success: true,
      message: 'Modifier updated successfully',
      data: this.formatModifier(updated),
    };
  }

  async remove(userId: string, restaurantId: string, modifierId: string) {
    const modifier = await this.prismaService.modifier.findUnique({
      where: { id: modifierId },
      select: { id: true, modifierGroupId: true },
    });

    if (!modifier) {
      throw new NotFoundException('Modifier not found');
    }

    const group = await this.prismaService.modifierGroup.findUnique({
      where: { id: modifier.modifierGroupId },
      select: { id: true, restaurantId: true },
    });

    if (!group || group.restaurantId !== restaurantId) {
      throw new ForbiddenException('You do not have access to this resource');
    }

    await this.checkGroupPermission(modifier.modifierGroupId, userId);

    await this.prismaService.modifier.delete({
      where: { id: modifierId },
    });

    return {
      success: true,
      message: 'Modifier deleted successfully',
    };
  }
}
