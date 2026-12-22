import { Module } from '@nestjs/common';
import { VendorTablesController, QrTablesController } from './qr-tables.controller';
import { QrTablesService } from './qr-tables.service';
import { DatabaseModule } from '@/database/database.module';
@Module({ imports:[DatabaseModule], controllers:[VendorTablesController, QrTablesController], providers:[QrTablesService] })
export class QrTablesModule {}
