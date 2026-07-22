import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { WalletsService } from './wallets.service';
import { DepositDto } from './dto/deposit.dto';

@Controller('wallets')
@UseGuards(JwtAuthGuard)
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get('me')
  async getBalance(@CurrentUser() user: JwtPayload) {
    const wallet = await this.walletsService.findByUserId(user.sub);
    return { balance: wallet.balance, currency: wallet.currency };
  }

  @Post('deposit')
  @HttpCode(HttpStatus.CREATED)
  deposit(@CurrentUser() user: JwtPayload, @Body() dto: DepositDto) {
    return this.walletsService.deposit(user.sub, dto.amount);
  }
}
