import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import {
  AddCartItemDto,
  UpdateCartItemDto,
  CalculateCartDto,
  CartResponseDto,
  CartItemAddedResponseDto,
  CartItemUpdatedResponseDto,
  CartCalculateResponseDto,
} from './dto';

@ApiTags('Cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({
    summary: 'Get current cart',
    description:
      "Retrieves the authenticated user's cart including items, quantities, selected modifiers and totals. Items that have become unavailable are flagged with `unavailable: true`.",
  })
  @ApiResponse({ status: 200, description: 'Cart retrieved successfully', type: CartResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCart(@Req() req: any) {
    return this.cartService.getCart(req.user.id);
  }

  @Post('items')
  @ApiOperation({
    summary: 'Add item to cart',
    description:
      'Adds a menu item to the cart. Prices are always resolved from the database and client-submitted prices are ignored. A cart may only contain items from a single restaurant.',
  })
  @ApiResponse({
    status: 201,
    description: 'Item added to cart successfully',
    type: CartItemAddedResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Item unavailable, invalid modifier selection or quantity out of range',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Item does not belong to the specified restaurant' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  async addItem(@Req() req: any, @Body() dto: AddCartItemDto) {
    return this.cartService.addItem(req.user.id, dto);
  }

  @Patch('items/:id')
  @ApiOperation({
    summary: 'Update cart item',
    description:
      'Updates the quantity and/or selected modifiers of a cart item. Modifier selections are re-validated and prices are recalculated from the database.',
  })
  @ApiResponse({
    status: 200,
    description: 'Cart item updated successfully',
    type: CartItemUpdatedResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid modifier selection, unavailable item or quantity out of range',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied to this cart item' })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  async updateItem(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCartItemDto
  ) {
    return this.cartService.updateItem(req.user.id, id, dto);
  }

  @Delete('items/:id')
  @ApiOperation({
    summary: 'Remove item from cart',
    description: "Removes a single item from the authenticated user's cart.",
  })
  @ApiResponse({ status: 200, description: 'Item removed from cart successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied to this cart item' })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  async removeItem(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.cartService.removeItem(req.user.id, id);
  }

  @Delete()
  @ApiOperation({
    summary: 'Clear cart',
    description: "Removes every item from the authenticated user's cart.",
  })
  @ApiResponse({ status: 200, description: 'Cart cleared successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async clearCart(@Req() req: any) {
    return this.cartService.clearCart(req.user.id);
  }

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate cart totals',
    description:
      'Calculates authoritative cart totals. Menu item and modifier prices are re-read from the database so price changes are always reflected. Delivery fee is resolved from the active delivery zone covering the supplied location, or the user default address when no coordinates are given.',
  })
  @ApiResponse({
    status: 200,
    description: 'Cart calculated successfully',
    type: CartCalculateResponseDto,
  })
  @ApiResponse({ status: 400, description: 'A cart item is no longer available' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Menu item for a cart item no longer exists' })
  async calculate(@Req() req: any, @Body() dto: CalculateCartDto) {
    return this.cartService.calculate(req.user.id, dto);
  }
}
