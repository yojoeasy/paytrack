import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomThrottlerGuard } from '../common/guards/custom-throttler.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { TransactionsService } from './transactions.service';
import { TransferDto } from './dto/transfer.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('transactions/transfer')
  @UseGuards(CustomThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  transfer(@CurrentUser() user: JwtPayload, @Body() dto: TransferDto) {
    return this.transactionsService.transfer(user.sub, dto);
  }

  @Get('transactions')
  getHistory(@CurrentUser() user: JwtPayload, @Query() query: QueryTransactionsDto) {
    return this.transactionsService.getHistory(user.sub, query);
  }
}
