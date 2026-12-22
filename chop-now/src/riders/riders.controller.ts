import { Controller, Post, Get, Patch, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { RidersService } from './riders.service';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';

@ApiTags('Riders')
@Controller('riders')
export class RidersController {
  constructor(private readonly service: RidersService) {}
  @Post()
  @ApiBearerAuth()
  @Roles(UserRole.RIDER)
  @ApiOperation({ summary: 'Create rider profile' })
  create(@CurrentUser() u: any, @Body() dto: any) { return this.service.create(u.id, dto); }
  @Get('me')
  @ApiBearerAuth()
  me(@CurrentUser() u: any) { return this.service.me(u.id); }
  @Patch('me')
  @ApiBearerAuth()
  update(@CurrentUser() u: any, @Body() dto: any) { return this.service.updateMe(u.id, dto); }
  @Post('me/online')
  @ApiBearerAuth()
  online(@CurrentUser() u: any) { return this.service.setOnline(u.id); }
  @Post('me/offline')
  @ApiBearerAuth()
  offline(@CurrentUser() u: any) { return this.service.setOffline(u.id); }
  @Get('me/deliveries')
  @ApiBearerAuth()
  deliveries(@CurrentUser() u: any) { return this.service.deliveries(u.id); }
}
