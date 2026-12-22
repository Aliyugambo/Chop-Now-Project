import { Controller, Post, Get, Patch, Delete, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { QrTablesService } from './qr-tables.service';

@ApiTags('Vendor Tables')
@Controller('vendor/tables')
export class VendorTablesController {
  constructor(private readonly service: QrTablesService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create table'}) create(@Body() dto:any, @CurrentUser() u:any) { return this.service.vendorCreate(dto.restaurantId, dto); }
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List tables'}) list(@CurrentUser() u:any, @Body() dto:any) { return this.service.vendorList(dto.restaurantId); }
  @Patch(':id') @ApiBearerAuth() @ApiOperation({summary:'Update table'}) update(@Param('id') id:string, @Body() dto:any) { return this.service.vendorUpdate(id, dto); }
  @Delete(':id') @ApiBearerAuth() @ApiOperation({summary:'Delete table'}) remove(@Param('id') id:string) { return this.service.vendorDelete(id); }
}

@ApiTags('QR Tables')
@Controller('qr/tables')
export class QrTablesController {
  constructor(private readonly service: QrTablesService) {}
  @Get(':token') @ApiOperation({summary:'Get table by QR token'}) get(@Param('token') token:string) { return this.service.getByToken(token); }
  @Post(':token/order') @ApiOperation({summary:'Order by QR token'}) order(@Param('token') token:string, @Body() dto:any) { return this.service.orderByToken(token, dto); }
}
