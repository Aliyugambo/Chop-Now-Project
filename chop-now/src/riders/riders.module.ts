import { Module } from '@nestjs/common';
import { RidersController } from './riders.controller';
import { RidersService } from './riders.service';
import { DatabaseModule } from '@/database/database.module';
@Module({ imports: [DatabaseModule], controllers: [RidersController], providers: [RidersService] })
export class RidersModule {}
