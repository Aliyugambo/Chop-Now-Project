import { Controller, Post, Get, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { GroupOrdersService } from './group-orders.service';

@ApiTags('Group Orders')
@Controller('group-orders')
export class GroupOrdersController {
  constructor(private readonly service: GroupOrdersService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create group order'}) create(@Body() dto:any, @CurrentUser() u:any) { return this.service.create(u.id, dto.restaurantId, dto); }
  @Get(':id') @ApiBearerAuth() @ApiOperation({summary:'Get group order'}) get(@Param('id') id:string) { return this.service.get(id); }
  @Post(':id/join') @ApiBearerAuth() @ApiOperation({summary:'Join via share code'}) join(@Body() dto:any, @CurrentUser() u:any) { return this.service.join(u.id, dto.shareCode); }
  @Post(':id/lock') @ApiBearerAuth() @ApiOperation({summary:'Lock'}) lock(@Param('id') id:string, @CurrentUser() u:any) { return this.service.lock(u.id, id); }
  @Post(':id/checkout') @ApiBearerAuth() @ApiOperation({summary:'Checkout'}) checkout(@Param('id') id:string, @CurrentUser() u:any) { return this.service.checkout(u.id, id); }
  @Post(':id/cancel') @ApiBearerAuth() @ApiOperation({summary:'Cancel'}) cancel(@Param('id') id:string, @CurrentUser() u:any) { return this.service.cancel(u.id, id); }
}
