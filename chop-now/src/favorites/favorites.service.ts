import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async listRestaurants(userId: string) {
    const items = await this.prisma.favoriteRestaurant.findMany({ where: { userId }, include: { restaurant: true } });
    return { success: true, message: 'Favorites', data: items };
  }
  async addRestaurant(userId: string, restaurantId: string) {
    try {
      const f = await this.prisma.favoriteRestaurant.create({ data: { userId, restaurantId } });
      return { success: true, message: 'Added', data: f };
    } catch { return { success: true, message: 'Already favorited' }; }
  }
  async removeRestaurant(userId: string, restaurantId: string) {
    await this.prisma.favoriteRestaurant.deleteMany({ where: { userId, restaurantId } });
    return { success: true, message: 'Removed' };
  }
  async listMenuItems(userId: string) {
    const items = await this.prisma.favoriteMenuItem.findMany({ where: { userId }, include: { menuItem: true } });
    return { success: true, message: 'Favorites', data: items };
  }
  async addMenuItem(userId: string, menuItemId: string) {
    try {
      const f = await this.prisma.favoriteMenuItem.create({ data: { userId, menuItemId } });
      return { success: true, message: 'Added', data: f };
    } catch { return { success: true, message: 'Already favorited' }; }
  }
  async removeMenuItem(userId: string, menuItemId: string) {
    await this.prisma.favoriteMenuItem.deleteMany({ where: { userId, menuItemId } });
    return { success: true, message: 'Removed' };
  }
}
