import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { WalletService } from './wallet.service';

@ApiTags('Wallet')
@Controller('wallet')
export class WalletController {
  constructor(private readonly service: WalletService) {}
  @Get() @ApiBearerAuth() @ApiOperation({summary:'Get wallet'}) get(@CurrentUser() u:any) { return this.service.get(u.id); }
  @Get('transactions') @ApiBearerAuth() @ApiOperation({summary:'Transactions'}) tx(@CurrentUser() u:any) { return this.service.transactions(u.id); }
}
