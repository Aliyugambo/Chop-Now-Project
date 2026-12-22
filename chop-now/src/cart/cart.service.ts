import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { haversineDistance } from '@/common/utils/geo.util';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { AddCartItemDto, UpdateCartItemDto, CalculateCartDto } from './dto';
import { CartPricingService, ModifierSelection, SelectionDetails } from './cart-pricing.service';

export { ModifierSelection, SelectionDetails };

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService,
    private readonly pricingService: CartPricingService
  ) {}

  async getCart(userId: string) {
    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            deliveryFee: true,
            minimumOrder: true,
            isDeliveryAvailable: true,
          },
        },
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart) {
      return {
        success: true,
        message: 'Cart is empty',
        data: this.emptyCartData(),
      };
    }

    const menuItemIds = cart.items.map((item: any) => item.menuItemId);
    const menuItems = await this.prismaService.menuItem.findMany({
      where: { id: { in: menuItemIds } },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        status: true,
        isAvailable: true,
      },
    });

    const menuItemMap = new Map(menuItems.map((item: any) => [item.id, item]));

    const groupIds = new Set<string>();
    for (const cartItem of cart.items) {
      const selections = cartItem.selectedModifiers as ModifierSelection[] | null;
      if (selections) {
        for (const selection of selections) {
          groupIds.add(selection.modifierGroupId);
        }
      }
    }

    const modifierGroups =
      groupIds.size > 0
        ? await this.prismaService.modifierGroup.findMany({
            where: { id: { in: Array.from(groupIds) } },
            include: { modifiers: true },
          })
        : [];

    const groupMap = new Map(modifierGroups.map((group: any) => [group.id, group]));

    let subtotal = 0;
    const items = cart.items.map((cartItem: any) => {
      const menuItem = menuItemMap.get(cartItem.menuItemId);
      const isAvailable = !!menuItem && menuItem.status === 'AVAILABLE' && menuItem.isAvailable;

      if (isAvailable) {
        subtotal += cartItem.totalPrice;
      }

      return {
        id: cartItem.id,
        menuItemId: cartItem.menuItemId,
        name: menuItem?.name ?? 'Item no longer available',
        description: menuItem?.description ?? null,
        imageUrl: menuItem?.imageUrl ?? null,
        price: parseFloat(cartItem.priceSnapshot.toFixed(2)),
        quantity: cartItem.quantity,
        modifiersTotal: parseFloat(cartItem.modifiersTotal.toFixed(2)),
        totalPrice: parseFloat(cartItem.totalPrice.toFixed(2)),
        selectedModifiers: this.pricingService.buildSelectionDetails(
          cartItem.selectedModifiers as ModifierSelection[] | null,
          groupMap
        ),
        unavailable: !isAvailable,
        createdAt: cartItem.createdAt,
        updatedAt: cartItem.updatedAt,
      };
    });

    const serviceFeeRate = this.pricingService.getServiceFeeRate();
    const serviceFee = this.pricingService.round(subtotal * serviceFeeRate);
    const discount = 0;
    const deliveryFee = this.pricingService.round(
      cart.restaurant?.isDeliveryAvailable ? cart.restaurant.deliveryFee : 0
    );
    const total = this.pricingService.round(subtotal + deliveryFee + serviceFee - discount);
    const minimumOrder = cart.restaurant?.minimumOrder ?? 0;

    return {
      success: true,
      message: 'Cart retrieved successfully',
      data: {
        cartId: cart.id,
        restaurant: cart.restaurant ? this.formatRestaurantInfo(cart.restaurant) : null,
        items,
        totals: {
          subtotal: this.pricingService.round(subtotal),
          deliveryFee,
          serviceFee,
          discount,
          total,
          minimumOrder,
          meetsMinimumOrder: subtotal >= minimumOrder,
        },
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
      },
    };
  }

  async addItem(userId: string, dto: AddCartItemDto) {
    const cart = await this.getOrCreateCart(userId, dto.restaurantId);

    if (cart.restaurantId && cart.restaurantId !== dto.restaurantId) {
      throw new BadRequestException(
        'Cannot add items from a different restaurant. Please clear your cart first.'
      );
    }

    const menuItem = await this.pricingService.fetchMenuItemWithModifiers(dto.menuItemId);

    if (!menuItem) {
      throw new NotFoundException('Menu item not found');
    }

    if (menuItem.restaurantId !== dto.restaurantId) {
      throw new ForbiddenException('This menu item does not belong to the specified restaurant');
    }

    if (menuItem.status !== 'AVAILABLE' || !menuItem.isAvailable) {
      throw new BadRequestException(`Menu item "${menuItem.name}" is currently unavailable`);
    }

    const maxQuantity = this.pricingService.getMaxQuantity(menuItem);
    const quantity = dto.quantity ?? 1;

    if (quantity > maxQuantity) {
      throw new BadRequestException(
        `Quantity cannot exceed the maximum of ${maxQuantity} for this item`
      );
    }

    const selections = (dto.selectedModifiers ?? []) as ModifierSelection[];
    const { modifiersTotal, selectionDetails } = this.pricingService.validateSelections(
      menuItem,
      selections
    );

    const basePrice = menuItem.price;
    const unitPrice = basePrice + modifiersTotal;
    const itemTotal = this.pricingService.round(unitPrice * quantity);

    const existing = await this.findMatchingCartItem(cart.id, dto.menuItemId, selections);

    let cartItem: any;

    if (existing) {
      const newQuantity = existing.quantity + quantity;

      if (newQuantity > maxQuantity) {
        throw new BadRequestException(
          `Quantity cannot exceed the maximum of ${maxQuantity} for this item`
        );
      }

      cartItem = await this.prismaService.cartItem.update({
        where: { id: existing.id },
        data: {
          quantity: newQuantity,
          priceSnapshot: basePrice,
          modifiersTotal,
          totalPrice: this.pricingService.round(unitPrice * newQuantity),
        },
      });
    } else {
      cartItem = await this.prismaService.cartItem.create({
        data: {
          cartId: cart.id,
          menuItemId: dto.menuItemId,
          quantity,
          priceSnapshot: basePrice,
          modifiersTotal,
          totalPrice: itemTotal,
          selectedModifiers:
            selections.length > 0 ? (selections as unknown as Prisma.InputJsonValue) : undefined,
        },
      });
    }

    this.logger.log(`Item ${dto.menuItemId} added to cart ${cart.id} for user ${userId}`);

    return {
      success: true,
      message: 'Item added to cart successfully',
      data: {
        cartId: cart.id,
        item: {
          id: cartItem.id,
          menuItemId: cartItem.menuItemId,
          name: menuItem.name,
          description: menuItem.description,
          imageUrl: menuItem.imageUrl,
          price: this.pricingService.round(basePrice),
          quantity: cartItem.quantity,
          modifiersTotal: this.pricingService.round(modifiersTotal),
          totalPrice: this.pricingService.round(cartItem.totalPrice),
          selectedModifiers: selectionDetails,
          createdAt: cartItem.createdAt,
          updatedAt: cartItem.updatedAt,
        },
      },
    };
  }

  async updateItem(userId: string, cartItemId: string, dto: UpdateCartItemDto) {
    const cartItem = await this.prismaService.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    if (cartItem.cart.userId !== userId) {
      throw new ForbiddenException('You do not have access to this cart item');
    }

    if (dto.quantity === undefined && dto.selectedModifiers === undefined) {
      throw new BadRequestException('No valid fields to update');
    }

    const menuItem = await this.pricingService.fetchMenuItemWithModifiers(cartItem.menuItemId);

    if (!menuItem) {
      throw new NotFoundException('Menu item not found');
    }

    if (menuItem.status !== 'AVAILABLE' || !menuItem.isAvailable) {
      throw new BadRequestException(`Menu item "${menuItem.name}" is currently unavailable`);
    }

    const maxQuantity = this.pricingService.getMaxQuantity(menuItem);
    const quantity = dto.quantity ?? cartItem.quantity;

    if (quantity > maxQuantity) {
      throw new BadRequestException(
        `Quantity cannot exceed the maximum of ${maxQuantity} for this item`
      );
    }

    const selections =
      dto.selectedModifiers !== undefined
        ? (dto.selectedModifiers as ModifierSelection[])
        : ((cartItem.selectedModifiers as ModifierSelection[] | null) ?? []);

    const { modifiersTotal, selectionDetails } = this.pricingService.validateSelections(
      menuItem,
      selections
    );

    const basePrice = menuItem.price;
    const unitPrice = basePrice + modifiersTotal;

    const updated = await this.prismaService.cartItem.update({
      where: { id: cartItemId },
      data: {
        quantity,
        priceSnapshot: basePrice,
        modifiersTotal,
        totalPrice: this.pricingService.round(unitPrice * quantity),
        selectedModifiers:
          dto.selectedModifiers !== undefined
            ? selections.length > 0
              ? (selections as unknown as Prisma.InputJsonValue)
              : Prisma.JsonNull
            : undefined,
      },
    });

    return {
      success: true,
      message: 'Cart item updated successfully',
      data: {
        cartId: cartItem.cartId,
        item: {
          id: updated.id,
          menuItemId: updated.menuItemId,
          name: menuItem.name,
          description: menuItem.description,
          imageUrl: menuItem.imageUrl,
          price: this.pricingService.round(basePrice),
          quantity: updated.quantity,
          modifiersTotal: this.pricingService.round(modifiersTotal),
          totalPrice: this.pricingService.round(updated.totalPrice),
          selectedModifiers: selectionDetails,
          createdAt: updated.createdAt,
          updatedAt: updated.updatedAt,
        },
      },
    };
  }

  async removeItem(userId: string, cartItemId: string) {
    const cartItem = await this.prismaService.cartItem.findUnique({
      where: { id: cartItemId },
      include: { cart: true },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    if (cartItem.cart.userId !== userId) {
      throw new ForbiddenException('You do not have access to this cart item');
    }

    await this.prismaService.cartItem.delete({
      where: { id: cartItemId },
    });

    return {
      success: true,
      message: 'Item removed from cart successfully',
    };
  }

  async clearCart(userId: string) {
    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!cart) {
      return {
        success: true,
        message: 'Cart is already empty',
      };
    }

    await this.prismaService.cart.delete({
      where: { id: cart.id },
    });

    this.logger.log(`Cart cleared for user ${userId}`);

    return {
      success: true,
      message: 'Cart cleared successfully',
    };
  }

  async calculate(userId: string, dto?: CalculateCartDto) {
    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            deliveryFee: true,
            minimumOrder: true,
            isDeliveryAvailable: true,
          },
        },
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return {
        success: true,
        message: 'Cart is empty',
        data: {
          cartId: cart?.id ?? null,
          restaurant: cart?.restaurant ? this.formatRestaurantInfo(cart.restaurant) : null,
          items: [],
          totals: this.emptyTotals(),
        },
      };
    }

    const { items, subtotal } = await this.pricingService.priceItems(cart.items);

    const deliveryFee = await this.resolveDeliveryFee(
      cart.restaurant,
      userId,
      dto?.latitude,
      dto?.longitude
    );

    const serviceFeeRate = this.pricingService.getServiceFeeRate();
    const serviceFee = this.pricingService.round(subtotal * serviceFeeRate);
    const discount = 0;
    const total = this.pricingService.round(subtotal + deliveryFee + serviceFee - discount);
    const minimumOrder = cart.restaurant?.minimumOrder ?? 0;

    return {
      success: true,
      message: 'Cart calculated successfully',
      data: {
        cartId: cart.id,
        restaurant: cart.restaurant ? this.formatRestaurantInfo(cart.restaurant) : null,
        items,
        totals: {
          subtotal: this.pricingService.round(subtotal),
          deliveryFee,
          serviceFee,
          discount,
          total,
          minimumOrder,
          meetsMinimumOrder: subtotal >= minimumOrder,
        },
      },
    };
  }

  private async getOrCreateCart(userId: string, restaurantId?: string) {
    const existing = await this.prismaService.cart.findUnique({
      where: { userId },
    });

    if (existing) {
      return existing;
    }

    return this.prismaService.cart.create({
      data: {
        userId,
        restaurantId: restaurantId ?? null,
      },
    });
  }

  private async findMatchingCartItem(
    cartId: string,
    menuItemId: string,
    selections: ModifierSelection[]
  ) {
    const items = await this.prismaService.cartItem.findMany({
      where: { cartId, menuItemId },
    });

    const target = this.pricingService.normalizeSelections(selections);

    return items.find(
      (item: any) =>
        this.pricingService.normalizeSelections(
          (item.selectedModifiers as ModifierSelection[] | null) ?? []
        ) === target
    );
  }

  private async resolveDeliveryFee(
    restaurant: any,
    userId: string,
    latitude?: number,
    longitude?: number
  ): Promise<number> {
    if (!restaurant) {
      return 0;
    }

    if (!restaurant.isDeliveryAvailable) {
      return 0;
    }

    let lat = latitude;
    let lon = longitude;

    if (lat === undefined || lon === undefined) {
      const address = await this.prismaService.address.findFirst({
        where: { userId, isDefault: true, deletedAt: null },
        select: { latitude: true, longitude: true },
      });

      if (address?.latitude != null && address?.longitude != null) {
        lat = address.latitude;
        lon = address.longitude;
      }
    }

    if (lat === undefined || lon === undefined) {
      return this.pricingService.round(restaurant.deliveryFee);
    }

    const zones = await this.prismaService.deliveryZone.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
    });

    if (zones.length === 0) {
      return this.pricingService.round(restaurant.deliveryFee);
    }

    let deliveryFee = restaurant.deliveryFee;
    let minDistance = Infinity;

    for (const zone of zones) {
      const distance = haversineDistance(lat, lon, zone.centerLatitude, zone.centerLongitude);

      if (distance <= zone.radiusKm && distance < minDistance) {
        minDistance = distance;
        deliveryFee = zone.deliveryFee;
      }
    }

    return this.pricingService.round(deliveryFee);
  }

  private formatRestaurantInfo(restaurant: any) {
    return {
      id: restaurant.id,
      name: restaurant.name,
      deliveryFee: this.pricingService.round(restaurant.deliveryFee),
      minimumOrder: this.pricingService.round(restaurant.minimumOrder),
      isDeliveryAvailable: restaurant.isDeliveryAvailable,
    };
  }

  private emptyTotals() {
    return {
      subtotal: 0,
      deliveryFee: 0,
      serviceFee: 0,
      discount: 0,
      total: 0,
      minimumOrder: 0,
      meetsMinimumOrder: true,
    };
  }

  private emptyCartData() {
    return {
      cartId: null,
      restaurant: null,
      items: [],
      totals: this.emptyTotals(),
      createdAt: null,
      updatedAt: null,
    };
  }
}
