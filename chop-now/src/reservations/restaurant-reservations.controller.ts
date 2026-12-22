import { Controller, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ReservationsService } from './reservations.service';

@ApiTags('Reservations')
@Controller('restaurants/:restaurantId/reservations')
export class RestaurantReservationsController {
  constructor(private readonly service: ReservationsService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create reservation'}) create(@Param('restaurantId') rid:string, @Body() dto:any, @CurrentUser() u:any) { return this.service.create(u.id, rid, { ...dto, restaurantId: rid }); }
}
