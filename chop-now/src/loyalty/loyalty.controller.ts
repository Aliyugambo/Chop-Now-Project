import { Controller, Get, Post, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { LoyaltyService } from './loyalty.service';

@ApiTags('Loyalty')
@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly service: LoyaltyService) {}
  @Get() @ApiBearerAuth() @ApiOperation({summary:'Account'}) get(@CurrentUser() u:any) { return this.service.get(u.id); }
  @Get('transactions') @ApiBearerAuth() @ApiOperation({summary:'Transactions'}) tx(@CurrentUser() u:any) { return this.service.transactions(u.id); }
  @Get('rewards') @ApiBearerAuth() @ApiOperation({summary:'Rewards'}) rewards() { return this.service.rewards(); }
  @Post('rewards/:id/redeem') @ApiBearerAuth() @ApiOperation({summary:'Redeem'}) redeem(@Param('id') id:string, @CurrentUser() u:any) { return this.service.redeem(u.id, id); }
}
