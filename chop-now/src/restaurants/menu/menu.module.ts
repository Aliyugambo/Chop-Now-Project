import { Module } from '@nestjs/common';
import { MenuController } from './menu.controller';
import { MenuService } from './menu.service';
import { MenuCategoryController } from './menu-category.controller';
import { MenuCategoryService } from './menu-category.service';
import { MenuItemController } from './menu-item.controller';
import { MenuItemService } from './menu-item.service';
import { ModifierGroupController } from './modifier-group.controller';
import { ModifierGroupService } from './modifier-group.service';
import { ModifierController } from './modifier.controller';
import { ModifierService } from './modifier.service';
import { DatabaseModule } from '@/database/database.module';
import { UploadsModule } from '@/uploads/uploads.module';

@Module({
  imports: [DatabaseModule, UploadsModule],
  controllers: [
    MenuController,
    MenuCategoryController,
    MenuItemController,
    ModifierGroupController,
    ModifierController,
  ],
  providers: [
    MenuService,
    MenuCategoryService,
    MenuItemService,
    ModifierGroupService,
    ModifierService,
  ],
  exports: [MenuService, MenuItemService, ModifierGroupService],
})
export class MenuModule {}
