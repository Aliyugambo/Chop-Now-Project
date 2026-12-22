import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { UpdateOperatingHoursDto, DayHoursDto, DayOfWeek } from './dto';

@Injectable()
export class OperatingHoursService {
  private readonly logger = new Logger(OperatingHoursService.name);

  constructor(private readonly prismaService: PrismaService) {}

  async updateOperatingHours(userId: string, restaurantId: string, dto: UpdateOperatingHoursDto) {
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
          'You do not have permission to update operating hours for this restaurant'
        );
      }
    }

    const daysProvided = dto.days.map((d) => d.dayOfWeek as string);
    const allDays = Object.values(DayOfWeek);
    const missingDays = allDays.filter((day) => !daysProvided.includes(day));

    if (missingDays.length > 0) {
      throw new BadRequestException(`Missing operating hours for: ${missingDays.join(', ')}`);
    }

    await this.validateHours(dto.days);

    await this.prismaService.$transaction(async (tx) => {
      for (const day of dto.days) {
        const existing = await tx.operatingHours.findFirst({
          where: { restaurantId, dayOfWeek: day.dayOfWeek },
        });

        if (existing) {
          await tx.operatingHours.update({
            where: { id: existing.id },
            data: {
              openTime: day.openTime ?? null,
              closeTime: day.closeTime ?? null,
              isClosed: day.isClosed,
            },
          });
        } else {
          await tx.operatingHours.create({
            data: {
              restaurantId,
              dayOfWeek: day.dayOfWeek,
              openTime: day.openTime ?? null,
              closeTime: day.closeTime ?? null,
              isClosed: day.isClosed,
            },
          });
        }
      }
    });

    return await this.getOperatingHours(userId, restaurantId);
  }

  async getOperatingHours(userId: string, restaurantId: string) {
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
          'You do not have permission to view operating hours for this restaurant'
        );
      }
    }

    const hours = await this.prismaService.operatingHours.findMany({
      where: {
        restaurantId,
      },
      orderBy: {
        dayOfWeek: 'asc',
      },
    });

    const orderedHours = this.orderHoursByDay(hours);

    return {
      success: true,
      message: 'Operating hours retrieved successfully',
      data: {
        hours: orderedHours,
      },
    };
  }

  async isRestaurantOpen(restaurantId: string, dateTime: Date): Promise<boolean> {
    const dayOfWeek = this.getDayOfWeek(dateTime);

    const hours = await this.prismaService.operatingHours.findFirst({
      where: {
        restaurantId,
        dayOfWeek,
      },
    });

    if (!hours || hours.isClosed) {
      return false;
    }

    if (!hours.openTime || !hours.closeTime) {
      return false;
    }

    const [openHour, openMinute] = hours.openTime.split(':').map(Number);
    const [closeHour, closeMinute] = hours.closeTime.split(':').map(Number);

    const openMinutes = openHour * 60 + openMinute;
    const closeMinutes = closeHour * 60 + closeMinute;

    const currentHour = dateTime.getHours();
    const currentMinute = dateTime.getMinutes();
    const currentMinutes = currentHour * 60 + currentMinute;

    if (closeMinutes < openMinutes) {
      return currentMinutes >= openMinutes || currentMinutes < closeMinutes;
    }

    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  }

  /**
   * Resolves whether a restaurant is open at a given point in time.
   *
   * Unlike {@link isRestaurantOpen}, a restaurant that has never configured
   * operating hours is reported as open, leaving the `isOpen` flag in charge.
   * This is used by the checkout engine, where a restaurant without a
   * published schedule must still be able to accept orders.
   */
  async getOpenState(
    restaurantId: string,
    dateTime: Date
  ): Promise<{ isOpen: boolean; hasOperatingHours: boolean }> {
    const dayOfWeek = this.getDayOfWeek(dateTime);

    const hours = await this.prismaService.operatingHours.findMany({
      where: { restaurantId },
    });

    if (hours.length === 0) {
      return { isOpen: true, hasOperatingHours: false };
    }

    const dayHours = hours.find((h) => h.dayOfWeek === dayOfWeek);

    if (!dayHours || dayHours.isClosed) {
      return { isOpen: false, hasOperatingHours: true };
    }

    if (!dayHours.openTime || !dayHours.closeTime) {
      return { isOpen: false, hasOperatingHours: true };
    }

    const [openHour, openMinute] = dayHours.openTime.split(':').map(Number);
    const [closeHour, closeMinute] = dayHours.closeTime.split(':').map(Number);

    const openMinutes = openHour * 60 + openMinute;
    const closeMinutes = closeHour * 60 + closeMinute;

    const currentMinutes = dateTime.getHours() * 60 + dateTime.getMinutes();

    if (closeMinutes < openMinutes) {
      return {
        isOpen: currentMinutes >= openMinutes || currentMinutes < closeMinutes,
        hasOperatingHours: true,
      };
    }

    return {
      isOpen: currentMinutes >= openMinutes && currentMinutes < closeMinutes,
      hasOperatingHours: true,
    };
  }

  private getDayOfWeek(date: Date): DayOfWeek {
    const dayMap: Record<number, DayOfWeek> = {
      0: DayOfWeek.SUNDAY,
      1: DayOfWeek.MONDAY,
      2: DayOfWeek.TUESDAY,
      3: DayOfWeek.WEDNESDAY,
      4: DayOfWeek.THURSDAY,
      5: DayOfWeek.FRIDAY,
      6: DayOfWeek.SATURDAY,
    };
    return dayMap[date.getDay()];
  }

  private async validateHours(days: DayHoursDto[]): Promise<void> {
    for (const day of days) {
      if (!day.isClosed) {
        if (!day.openTime || !day.closeTime) {
          throw new BadRequestException(
            `Open and close times are required for ${day.dayOfWeek} when not closed`
          );
        }

        if (day.openTime === day.closeTime) {
          throw new BadRequestException(
            `Opening and closing times cannot be the same for ${day.dayOfWeek}`
          );
        }
      }
    }
  }

  private orderHoursByDay(hours: any[]): any[] {
    const dayOrder = [
      DayOfWeek.MONDAY,
      DayOfWeek.TUESDAY,
      DayOfWeek.WEDNESDAY,
      DayOfWeek.THURSDAY,
      DayOfWeek.FRIDAY,
      DayOfWeek.SATURDAY,
      DayOfWeek.SUNDAY,
    ];

    const hoursMap = hours.reduce(
      (acc, h) => ({ ...acc, [h.dayOfWeek]: h }),
      {} as Record<string, any>
    );

    return dayOrder.map((day) => hoursMap[day]).filter(Boolean);
  }
}
