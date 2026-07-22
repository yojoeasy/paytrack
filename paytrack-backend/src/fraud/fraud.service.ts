import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { MoreThan, Repository } from 'typeorm';
import { Transaction } from '../common/database/entities';

const RAPID_TRANSFER_WINDOW_MS = 60 * 1000;

@Injectable()
export class FraudService {
  constructor(
    @InjectRepository(Transaction) private readonly transactionsRepo: Repository<Transaction>,
    private readonly config: ConfigService,
  ) {}

  async shouldFlag(senderWalletId: string, amount: number): Promise<boolean> {
    const threshold = Number(this.config.get('FRAUD_LARGE_AMOUNT_THRESHOLD') ?? 5_000_000);
    if (amount > threshold) return true;

    const rapidLimit = Number(this.config.get('FRAUD_RAPID_TRANSFER_LIMIT') ?? 5);
    const recentCount = await this.transactionsRepo.count({
      where: {
        senderWalletId,
        type: 'transfer',
        createdAt: MoreThan(new Date(Date.now() - RAPID_TRANSFER_WINDOW_MS)),
      },
    });
    return recentCount >= rapidLimit;
  }
}
