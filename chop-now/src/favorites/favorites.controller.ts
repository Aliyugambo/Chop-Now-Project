import { Controller, Get, Post, Delete, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { FavoritesService } from './favorites.service';

@ApiTags('Favorites')
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly service: FavoritesService) {}
  @Get('restaurants') @ApiBearerAuth() @ApiOperation({summary:'List restaurant favorites'}) listR(@CurrentUser() u:any) { return this.service.listRestaurants(u.id); }
  @Post('restaurants/:restaurantId') @ApiBearerAuth() @ApiOperation({summary:'Add'}) addR(@Param('restaurantId') id:string, @CurrentUser() u:any) { return this.service.addRestaurant(u.id, id); }
  @Delete('restaurants/:restaurantId') @ApiBearerAuth() @ApiOperation({summary:'Remove'}) remR(@Param('restaurantId') id:string, @CurrentUser() u:any) { return this.service.removeRestaurant(u.id, id); }
  @Get('menu-items') @ApiBearerAuth() @ApiOperation({summary:'List menu item favorites'}) listM(@CurrentUser() u:any) { return this.service.listMenuItems(u.id); }
  @Post('menu-items/:menuItemId') @ApiBearerAuth() @ApiOperation({summary:'Add'}) addM(@Param('menuItemId') id:string, @CurrentUser() u:any) { return this.service.addMenuItem(u.id, id); }
  @Delete('menu-items/:menuItemId') @ApiBearerAuth() @ApiOperation({summary:'Remove'}) remM(@Param('menuItemId') id:string, @CurrentUser() u:any) { return this.service.removeMenuItem(u.id, id); }
}
