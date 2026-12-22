import { Controller, Get, Patch, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List'}) list(@CurrentUser() u:any) { return this.service.list(u.id); }
  @Patch(':id/read') @ApiBearerAuth() @ApiOperation({summary:'Mark read'}) read(@Param('id') id:string, @CurrentUser() u:any) { return this.service.markRead(u.id, id); }
  @Post('read-all') @ApiBearerAuth() @ApiOperation({summary:'Read all'}) readAll(@CurrentUser() u:any) { return this.service.readAll(u.id); }
  @Get('preferences') @ApiBearerAuth() @ApiOperation({summary:'Prefs'}) prefs(@CurrentUser() u:any) { return this.service.getPrefs(u.id); }
  @Patch('preferences') @ApiBearerAuth() @ApiOperation({summary:'Update prefs'}) updatePrefs(@CurrentUser() u:any, @Body() dto:any) { return this.service.updatePrefs(u.id, dto); }
}
