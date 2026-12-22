import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { OrderService } from './order.service';
import {
  CreateOrderDto,
  OrderListQueryDto,
  CancelOrderDto,
  OrderResponseDto,
  PaginatedOrdersResponseDto,
} from './dto';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({
    summary: 'Create order',
    description:
      'Places an order. Prices, fees, discounts and the final total are recalculated on the server from database prices; a total sent by the client is ignored. The order, its items, the modifier snapshots, the delivery address snapshot, the initial status history and the payment record are written in a single transaction. The customer cart is emptied once the order is created.',
  })
  @ApiResponse({ status: 201, description: 'Order created successfully', type: OrderResponseDto })
  @ApiResponse({ status: 400, description: 'A checkout validation failed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'The account cannot place orders' })
  @ApiResponse({ status: 404, description: 'Restaurant, address or coupon not found' })
  async create(@Req() req: any, @Body() dto: CreateOrderDto) {
    return this.orderService.create(req.user.id, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List my orders',
    description:
      'Retrieves the authenticated customer orders with pagination and filtering. Customers can only ever see their own orders.',
  })
  @ApiResponse({
    status: 200,
    description: 'Orders retrieved successfully',
    type: PaginatedOrdersResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid filter or date' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(@Req() req: any, @Query() query: OrderListQueryDto) {
    return this.orderService.findAll(req.user.id, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get an order',
    description:
      'Retrieves a single order by its id or its order number. Only the customer who placed the order can retrieve it.',
  })
  @ApiResponse({ status: 200, description: 'Order retrieved successfully', type: OrderResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied to this order' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(@Req() req: any, @Param('id') id: string) {
    return this.orderService.findOne(req.user.id, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an order',
    description:
      'Cancels an order that has not started preparing yet. A coupon applied to the order is released and a completed payment is marked as refunded.',
  })
  @ApiResponse({ status: 200, description: 'Order cancelled successfully', type: OrderResponseDto })
  @ApiResponse({ status: 400, description: 'The order can no longer be cancelled' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied to this order' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async cancel(@Req() req: any, @Param('id') id: string, @Body() dto: CancelOrderDto) {
    return this.orderService.cancel(req.user.id, id, dto);
  }
}
