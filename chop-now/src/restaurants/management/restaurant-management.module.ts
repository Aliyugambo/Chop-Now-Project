import { Module } from '@nestjs/common';
import { RestaurantManagementController } from './restaurant-management.controller';
import { RestaurantManagementService } from './restaurant-management.service';
import { DatabaseModule } from '@/database/database.module';
import { UploadsModule } from '@/uploads/uploads.module';

@Module({
  imports: [DatabaseModule, UploadsModule],
  controllers: [RestaurantManagementController],
  providers: [RestaurantManagementService],
  exports: [RestaurantManagementService],
})
export class RestaurantManagementModule {}
