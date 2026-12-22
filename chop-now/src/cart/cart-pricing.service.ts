import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma.service';
import { ConfigService } from '@nestjs/config';

export interface ModifierSelection {
  modifierGroupId: string;
  modifierIds: string[];
}

export interface SelectionDetails {
  modifierGroupId: string;
  name: string;
  selectionMode: string;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  modifiers: any[];
}

/**
 * Single source of truth for cart item pricing.
 *
 * Prices are always resolved from the database; client supplied prices are
 * never trusted. Shared by the cart module and the checkout preview so both
 * produce identical totals.
 */
@Injectable()
export class CartPricingService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService
  ) {}

  async fetchMenuItemWithModifiers(menuItemId: string) {
    return this.prismaService.menuItem.findUnique({
      where: { id: menuItemId },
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
  }

  /**
   * Loads every menu item referenced by the given rows and prices each row
   * using authoritative database prices.
   *
   * @throws NotFoundException when a referenced menu item no longer exists
   * @throws BadRequestException when a menu item is unavailable or a modifier
   * selection violates the group constraints
   */
  async priceItems(rows: any[]): Promise<{ items: any[]; subtotal: number }> {
    const menuItemIds = Array.from(new Set(rows.map((row) => row.menuItemId)));

    const menuItems = await this.prismaService.menuItem.findMany({
      where: { id: { in: menuItemIds } },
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

    const menuItemMap = new Map(menuItems.map((item: any) => [item.id, item]));

    let subtotal = 0;

    const items = rows.map((row) => {
      const menuItem = menuItemMap.get(row.menuItemId);

      if (!menuItem) {
        throw new NotFoundException(`Menu item ${row.menuItemId} no longer exists`);
      }

      if (menuItem.status !== 'AVAILABLE' || !menuItem.isAvailable) {
        throw new BadRequestException(`Menu item "${menuItem.name}" is no longer available`);
      }

      const selections = (row.selectedModifiers as ModifierSelection[] | null) ?? [];

      const { modifiersTotal, selectionDetails } = this.validateSelections(menuItem, selections);

      const basePrice = menuItem.price;
      const totalPrice = this.round((basePrice + modifiersTotal) * row.quantity);

      subtotal += totalPrice;

      return {
        ...row,
        id: row.id,
        menuItemId: row.menuItemId,
        name: menuItem.name,
        description: menuItem.description,
        imageUrl: menuItem.imageUrl,
        price: this.round(basePrice),
        quantity: row.quantity,
        modifiersTotal: this.round(modifiersTotal),
        totalPrice,
        selectedModifiers: selectionDetails,
      };
    });

    return { items, subtotal: this.round(subtotal) };
  }

  /**
   * Validates a set of modifier selections against a menu item and returns the
   * total price adjustment together with the resolved modifier details.
   */
  validateSelections(
    menuItem: any,
    selections: ModifierSelection[]
  ): { modifiersTotal: number; selectionDetails: SelectionDetails[] } {
    const groupMap = new Map<string, any>();
    for (const link of menuItem.modifierGroups ?? []) {
      groupMap.set(link.modifierGroupId, link.modifierGroup);
    }

    const selectionMap = new Map<string, string[]>();
    for (const selection of selections) {
      const existing = selectionMap.get(selection.modifierGroupId) ?? [];
      selectionMap.set(selection.modifierGroupId, [...existing, ...selection.modifierIds]);
    }

    for (const link of menuItem.modifierGroups ?? []) {
      if (link.modifierGroup.isRequired && !selectionMap.has(link.modifierGroupId)) {
        throw new BadRequestException(
          `Modifier group "${link.modifierGroup.name}" is required and must have at least ${link.modifierGroup.minSelections} selection(s)`
        );
      }
    }

    let modifiersTotal = 0;
    const selectionDetails: SelectionDetails[] = [];

    for (const [groupId, modifierIds] of selectionMap.entries()) {
      const group = groupMap.get(groupId);

      if (!group) {
        throw new BadRequestException(
          `Modifier group ${groupId} is not associated with this menu item`
        );
      }

      if (!group.isAvailable) {
        throw new BadRequestException(`Modifier group "${group.name}" is not available`);
      }

      const uniqueIds = Array.from(new Set(modifierIds));
      const selectedModifiers = group.modifiers.filter(
        (modifier: any) => uniqueIds.includes(modifier.id) && modifier.isAvailable
      );

      if (selectedModifiers.length !== uniqueIds.length) {
        throw new BadRequestException(
          'One or more selected modifiers are not available or invalid'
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

      let groupTotal = 0;
      for (const modifier of selectedModifiers) {
        groupTotal += modifier.priceAdjustment;
      }
      modifiersTotal += groupTotal;

      selectionDetails.push({
        modifierGroupId: groupId,
        name: group.name,
        selectionMode: group.selectionMode,
        minSelections: group.minSelections,
        maxSelections: group.maxSelections,
        isRequired: group.isRequired,
        modifiers: selectedModifiers.map((modifier: any) => ({
          id: modifier.id,
          name: modifier.name,
          description: modifier.description,
          priceAdjustment: modifier.priceAdjustment,
          imageUrl: modifier.imageUrl,
          isAvailable: modifier.isAvailable,
          displayOrder: modifier.displayOrder,
        })),
      });
    }

    return {
      modifiersTotal,
      selectionDetails,
    };
  }

  buildSelectionDetails(
    selections: ModifierSelection[] | null,
    groupMap: Map<string, any>
  ): SelectionDetails[] {
    if (!selections || selections.length === 0) {
      return [];
    }

    const details: SelectionDetails[] = [];

    for (const selection of selections) {
      const group = groupMap.get(selection.modifierGroupId);

      if (!group) {
        continue;
      }

      const selectedModifiers = group.modifiers.filter((modifier: any) =>
        selection.modifierIds.includes(modifier.id)
      );

      details.push({
        modifierGroupId: selection.modifierGroupId,
        name: group.name,
        selectionMode: group.selectionMode,
        minSelections: group.minSelections,
        maxSelections: group.maxSelections,
        isRequired: group.isRequired,
        modifiers: selectedModifiers.map((modifier: any) => ({
          id: modifier.id,
          name: modifier.name,
          description: modifier.description,
          priceAdjustment: modifier.priceAdjustment,
          imageUrl: modifier.imageUrl,
          isAvailable: modifier.isAvailable,
          displayOrder: modifier.displayOrder,
        })),
      });
    }

    return details;
  }

  normalizeSelections(selections: ModifierSelection[]): string {
    return selections
      .map(
        (selection) => `${selection.modifierGroupId}:${[...selection.modifierIds].sort().join(',')}`
      )
      .sort()
      .join('|');
  }

  getMaxQuantity(menuItem: any): number {
    const configured = this.configService.get<number>('app.maxCartQuantityPerItem');
    const fallback = typeof configured === 'number' ? configured : 99;

    if (menuItem.maxQuantity === 0 || menuItem.maxQuantity == null) {
      return fallback;
    }

    return menuItem.maxQuantity;
  }

  getServiceFeeRate(): number {
    const rate = this.configService.get<number>('app.serviceFeeRate');
    return typeof rate === 'number' && !Number.isNaN(rate) ? rate : 0.05;
  }

  round(value: number): number {
    return parseFloat(value.toFixed(2));
  }
}
