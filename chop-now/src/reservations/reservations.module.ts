import { Module } from '@nestjs/common';
import { ReservationsController, VendorReservationsController } from './reservations.controller';
import { RestaurantReservationsController } from './restaurant-reservations.controller';
import { ReservationsService } from './reservations.service';
import { DatabaseModule } from '@/database/database.module';
@Module({ imports:[DatabaseModule], controllers:[ReservationsController, VendorReservationsController, RestaurantReservationsController], providers:[ReservationsService] })
export class ReservationsModule {}
