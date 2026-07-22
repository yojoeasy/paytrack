import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Wallet, Transaction, LedgerEntry } from '../common/database/entities';

@Injectable()
export class WalletsService {
  constructor(
    @InjectRepository(Wallet) private readonly walletsRepo: Repository<Wallet>,
    private readonly dataSource: DataSource,
  ) {}

  async createForUser(userId: string, manager: EntityManager): Promise<Wallet> {
    const wallet = manager.create(Wallet, { userId, balance: 0, currency: 'INR' });
    return manager.save(wallet);
  }

  async findByUserId(userId: string): Promise<Wallet> {
    const wallet = await this.walletsRepo.findOne({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return wallet;
  }

  async deposit(userId: string, amount: number) {
    return this.dataSource.transaction(async (manager) => {
      const wallet = await manager
        .createQueryBuilder(Wallet, 'wallet')
        .setLock('pessimistic_write')
        .where('wallet.user_id = :userId', { userId })
        .getOne();
      if (!wallet) throw new NotFoundException('Wallet not found');

      wallet.balance += amount;
      await manager.save(wallet);

      const transaction = manager.create(Transaction, {
        senderWalletId: null,
        receiverWalletId: wallet.id,
        amount,
        status: 'success',
        type: 'deposit',
      });
      await manager.save(transaction);

      const ledgerEntry = manager.create(LedgerEntry, {
        transactionId: transaction.id,
        walletId: wallet.id,
        entryType: 'credit',
        amount,
        balanceAfter: wallet.balance,
      });
      await manager.save(ledgerEntry);

      return { transactionId: transaction.id, newBalance: wallet.balance, status: transaction.status };
    });
  }
}
