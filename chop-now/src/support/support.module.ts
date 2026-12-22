import { Module } from '@nestjs/common';
import { SupportController, AdminSupportController } from './support.controller';
import { SupportService } from './support.service';
import { DatabaseModule } from '@/database/database.module';
@Module({ imports:[DatabaseModule], controllers:[SupportController, AdminSupportController], providers:[SupportService] })
export class SupportModule {}
