import { Controller, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser as CU } from '@/common/decorators/current-user.decorator';
import { DeliveriesService } from './deliveries.service';
import { Roles } from '@/common/decorators/roles.decorator';
import { UserRole } from '@/common/enums';

@ApiTags('Deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly service: DeliveriesService) {}
  @Post(':id/assign') @ApiBearerAuth() @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN) @ApiOperation({summary:'Assign'}) assign(@Param('id') id: string, @Body() b:any) { return this.service.assign(id, b.riderId); }
  @Post(':id/unassign') @ApiBearerAuth() @ApiOperation({summary:'Unassign'}) unassign(@Param('id') id: string) { return this.service.unassign(id); }
  @Post(':id/accept') @ApiBearerAuth() @ApiOperation({summary:'Accept'}) accept(@Param('id') id: string, @CU() u:any) { return this.service.accept(id, u.id); }
  @Post(':id/arrived') @ApiBearerAuth() @ApiOperation({summary:'Arrived'}) arrived(@Param('id') id: string, @CU() u:any) { return this.service.arrived(id, u.id); }
  @Post(':id/pickup') @ApiBearerAuth() @ApiOperation({summary:'Pickup'}) pickup(@Param('id') id: string, @CU() u:any) { return this.service.pickup(id, u.id); }
  @Post(':id/out-for-delivery') @ApiBearerAuth() @ApiOperation({summary:'Out for delivery'}) out(@Param('id') id: string, @CU() u:any) { return this.service.outForDelivery(id, u.id); }
  @Post(':id/delivered') @ApiBearerAuth() @ApiOperation({summary:'Delivered'}) delivered(@Param('id') id: string, @CU() u:any) { return this.service.delivered(id, u.id); }
}
