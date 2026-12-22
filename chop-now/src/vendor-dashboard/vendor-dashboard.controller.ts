import { Controller, Get, Query, Patch, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { VendorDashboardService } from './vendor-dashboard.service';
import { VendorStatus } from '@prisma/client';

@ApiTags('Vendor Dashboard')
@Controller('vendor/dashboard')
export class VendorDashboardController {
  constructor(private readonly service: VendorDashboardService) {}
  @Get('summary') @ApiBearerAuth() @ApiOperation({summary:'Summary'}) summary(@CurrentUser() u:any, @Query('restaurantId') rid:string, @Query('filter') f?:string, @Query('from') from?:string, @Query('to') to?:string) { return this.service.summary(u.id, rid, f, from, to); }
  @Get('orders') @ApiBearerAuth() @ApiOperation({summary:'Orders'}) orders(@CurrentUser() u:any, @Query('restaurantId') rid:string, @Query('filter') f?:string, @Query('from') from?:string, @Query('to') to?:string) { return this.service.orders(u.id, rid, f, from, to); }
  @Get('revenue') @ApiBearerAuth() @ApiOperation({summary:'Revenue'}) revenue(@CurrentUser() u:any, @Query('restaurantId') rid:string, @Query('filter') f?:string, @Query('from') from?:string, @Query('to') to?:string) { return this.service.revenue(u.id, rid, f, from, to); }
  @Get('financials') @ApiBearerAuth() @ApiOperation({summary:'Restaurant financials'}) financials(@CurrentUser() u:any, @Query('restaurantId') rid:string, @Query('filter') f?:string, @Query('from') from?:string, @Query('to') to?:string) { return this.service.financials(u.id, rid, f, from, to); }
  @Get('top-items') @ApiBearerAuth() @ApiOperation({summary:'Top items'}) top(@CurrentUser() u:any, @Query('restaurantId') rid:string, @Query('filter') f?:string, @Query('from') from?:string, @Query('to') to?:string) { return this.service.topItems(u.id, rid, f, from, to); }
  @Get('customers') @ApiBearerAuth() @ApiOperation({summary:'Customers'}) customers(@CurrentUser() u:any, @Query('restaurantId') rid:string) { return this.service.customers(u.id, rid); }
  @Get('restaurants/:restaurantId/orders/:orderId') @ApiBearerAuth() @ApiOperation({summary:'Order detail'}) orderDetail(@CurrentUser() u:any, @Param('restaurantId') restaurantId:string, @Param('orderId') orderId:string) { return this.service.orderDetail(u.id, restaurantId, orderId); }
  @Patch('restaurants/:restaurantId/orders/:orderId/status') @ApiBearerAuth() @ApiOperation({summary:'Update vendor status'}) updateOrderStatus(@CurrentUser() u:any, @Param('restaurantId') restaurantId:string, @Param('orderId') orderId:string, @Body() body: { status: VendorStatus }) { return this.service.updateOrderStatus(u.id, restaurantId, orderId, body.status); }
}
