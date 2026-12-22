import { Controller, Post, Get, Patch, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { SupportService } from './support.service';

@ApiTags('Support')
@Controller('support/tickets')
export class SupportController {
  constructor(private readonly service: SupportService) {}
  @Post() @ApiBearerAuth() @ApiOperation({summary:'Create ticket'}) create(@Body() dto:any, @CurrentUser() u:any) { return this.service.create(u.id, dto); }
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List my tickets'}) list(@CurrentUser() u:any) { return this.service.listMine(u.id); }
  @Get(':id') @ApiBearerAuth() @ApiOperation({summary:'Get ticket'}) get(@Param('id') id:string, @CurrentUser() u:any) { return this.service.get(id, u.id); }
  @Post(':id/messages') @ApiBearerAuth() @ApiOperation({summary:'Add message'}) msg(@Param('id') id:string, @Body() dto:any, @CurrentUser() u:any) { return this.service.addMessage(id, u.id, dto.body); }
  @Post(':id/close') @ApiBearerAuth() @ApiOperation({summary:'Close ticket'}) close(@Param('id') id:string, @CurrentUser() u:any) { return this.service.close(id, u.id); }
}

@ApiTags('Admin Support')
@Controller('admin/support/tickets')
export class AdminSupportController {
  constructor(private readonly service: SupportService) {}
  @Get() @ApiBearerAuth() @ApiOperation({summary:'List all tickets'}) list() { return this.service.adminList(); }
  @Patch(':id') @ApiBearerAuth() @ApiOperation({summary:'Update ticket'}) update(@Param('id') id:string, @Body() dto:any) { return this.service.adminUpdate(id, dto); }
  @Post(':id/messages') @ApiBearerAuth() @ApiOperation({summary:'Add message'}) msg(@Param('id') id:string, @Body() dto:any, @CurrentUser() u:any) { return this.service.addMessage(id, u.id, dto.body); }
}
