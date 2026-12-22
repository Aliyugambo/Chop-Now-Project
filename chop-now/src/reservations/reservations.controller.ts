import { Controller, Post, Get, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ReservationsService } from './reservations.service';

@ApiTags('Reservations')
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly service: ReservationsService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create reservation'}) create(@Body() dto:any, @CurrentUser() u:any) { return this.service.create(u.id, dto.restaurantId, dto); }
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List my reservations'}) list(@CurrentUser() u:any) { return this.service.list(u.id); }
  @Get(':id') @ApiBearerAuth() @ApiOperation({summary:'Get reservation'}) get(@Param('id') id:string, @CurrentUser() u:any) { return this.service.get(id, u.id); }
  @Post(':id/cancel') @ApiBearerAuth() @ApiOperation({summary:'Cancel'}) cancel(@Param('id') id:string, @CurrentUser() u:any) { return this.service.cancel(id, u.id); }
}

@ApiTags('Vendor Reservations')
@Controller('vendor/reservations')
export class VendorReservationsController {
  constructor(private readonly service: ReservationsService) {}
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List'}) list(@Query('restaurantId') rid?:string) { return this.service.vendorList(rid); }
  @Post(':id/confirm') @ApiBearerAuth() @ApiOperation({summary:'Confirm'}) confirm(@Param('id') id:string) { return this.service.setStatus(id, 'CONFIRMED'); }
  @Post(':id/seated') @ApiBearerAuth() @ApiOperation({summary:'Seated'}) seated(@Param('id') id:string) { return this.service.setStatus(id, 'SEATED'); }
  @Post(':id/completed') @ApiBearerAuth() @ApiOperation({summary:'Completed'}) completed(@Param('id') id:string) { return this.service.setStatus(id, 'COMPLETED'); }
  @Post(':id/no-show') @ApiBearerAuth() @ApiOperation({summary:'No show'}) noShow(@Param('id') id:string) { return this.service.setStatus(id, 'NO_SHOW'); }
}
