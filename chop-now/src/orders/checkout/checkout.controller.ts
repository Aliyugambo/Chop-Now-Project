import { Controller, Post, Body, Req, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { CheckoutService } from './checkout.service';
import { CheckoutPreviewDto, CheckoutPreviewResponseDto } from './dto';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders/checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Preview checkout',
    description:
      'Calculates the final order summary before payment. The subtotal, delivery fee, service fee, platform fee, tax and discount are all computed server side from database prices; client supplied prices are ignored. Validates restaurant availability, operating hours, menu item and modifier availability, delivery zone, minimum order, coupon, schedule and address. No order is created by this endpoint.',
  })
  @ApiResponse({
    status: 200,
    description: 'Checkout preview generated successfully',
    type: CheckoutPreviewResponseDto,
  })
  @ApiResponse({ status: 400, description: 'A checkout validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Restaurant, address or coupon not found' })
  async preview(@Req() req: any, @Body() dto: CheckoutPreviewDto) {
    return this.checkoutService.preview(req.user.id, dto);
  }
}
