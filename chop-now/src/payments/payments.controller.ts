import { Controller, Post, Get, Body, Param, Req, Headers, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { PaymentsService } from './payments.service';
import { InitializePaymentDto } from './dto/initialize-payment.dto';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Post('initialize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initialize Paystack payment for an order' })
  initialize(@CurrentUser() user: any, @Body() dto: InitializePaymentDto) {
    return this.service.initialize(user.id, dto.orderId, dto.callbackUrl);
  }

  @Get(':reference/verify')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify a Paystack payment' })
  verify(@Param('reference') reference: string, @CurrentUser() user: any) {
    return this.service.verify(reference, user.id);
  }

  @Post('webhook')
  @Public()
  @ApiOperation({ summary: 'Paystack webhook' })
  webhook(@Req() req: any, @Headers('x-paystack-signature') signature: string) {
    const raw = req.rawBody ? req.rawBody.toString() : JSON.stringify(req.body);
    return this.service.webhook(raw, signature);
  }

  @Post(':paymentId/refund')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund a payment' })
  refund(@Param('paymentId') paymentId: string, @CurrentUser() user: any, @Body() body: any) {
    return this.service.refund(user.id, paymentId, body?.amount, body?.reason, user.roles || []);
  }
}

@Controller('orders')
export class OrderRefundsController {
  constructor(private readonly service: PaymentsService) {}
  @Get(':orderId/refunds')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List refunds for an order' })
  list(@Param('orderId') orderId: string) {
    return this.service.listRefunds(orderId);
  }
}
