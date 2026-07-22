import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Transaction, LedgerEntry, Wallet, TransactionStatus } from '../common/database/entities';
import { UsersService } from '../users/users.service';
import { WalletsService } from '../wallets/wallets.service';
import { FraudService } from '../fraud/fraud.service';
import { TransferDto } from './dto/transfer.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction) private readonly transactionsRepo: Repository<Transaction>,
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly walletsService: WalletsService,
    private readonly fraudService: FraudService,
  ) {}

  async transfer(senderUserId: string, dto: TransferDto) {
    const existing = await this.transactionsRepo.findOne({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existing) {
      throw new ConflictException('Duplicate idempotency key: request already processed');
    }

    const senderWallet = await this.walletsService.findByUserId(senderUserId);

    const recipient = await this.usersService.findByEmail(dto.recipientEmail);
    if (!recipient) throw new NotFoundException('Recipient not found');

    const receiverWallet = await this.walletsService.findByUserId(recipient.id);
    if (senderWallet.id === receiverWallet.id) {
      throw new BadRequestException('Cannot transfer to yourself');
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        // Lock both wallets in a fixed order (by id) — locking in the same order
        // on every transfer prevents two opposite-direction concurrent transfers
        // (A->B and B->A) from deadlocking on each other's row lock.
        const ids = [senderWallet.id, receiverWallet.id].sort();
        const locked = await manager
          .createQueryBuilder(Wallet, 'wallet')
          .setLock('pessimistic_write')
          .where('wallet.id IN (:...ids)', { ids })
          .getMany();

        const lockedSender = locked.find((w) => w.id === senderWallet.id)!;
        const lockedReceiver = locked.find((w) => w.id === receiverWallet.id)!;

        if (lockedSender.balance < dto.amount) {
          throw new BadRequestException('Insufficient balance');
        }

        lockedSender.balance -= dto.amount;
        lockedReceiver.balance += dto.amount;
        await manager.save([lockedSender, lockedReceiver]);

        const flagged = await this.fraudService.shouldFlag(lockedSender.id, dto.amount);
        const status: TransactionStatus = flagged ? 'flagged' : 'success';

        const transaction = manager.create(Transaction, {
          senderWalletId: lockedSender.id,
          receiverWalletId: lockedReceiver.id,
          amount: dto.amount,
          status,
          type: 'transfer',
          idempotencyKey: dto.idempotencyKey,
        });
        await manager.save(transaction);

        await manager.save(LedgerEntry, [
          {
            transactionId: transaction.id,
            walletId: lockedSender.id,
            entryType: 'debit',
            amount: dto.amount,
            balanceAfter: lockedSender.balance,
          },
          {
            transactionId: transaction.id,
            walletId: lockedReceiver.id,
            entryType: 'credit',
            amount: dto.amount,
            balanceAfter: lockedReceiver.balance,
          },
        ]);

        return { transactionId: transaction.id, status: transaction.status, newBalance: lockedSender.balance };
      });
    } catch (err) {
      if (this.isUniqueViolation(err)) {
        throw new ConflictException('Duplicate idempotency key: request already processed');
      }
      throw err;
    }
  }

  async getHistory(userId: string, query: QueryTransactionsDto) {
    const wallet = await this.walletsService.findByUserId(userId);

    const qb = this.transactionsRepo
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.senderWallet', 'senderWallet')
      .leftJoinAndSelect('senderWallet.user', 'senderUser')
      .leftJoinAndSelect('t.receiverWallet', 'receiverWallet')
      .leftJoinAndSelect('receiverWallet.user', 'receiverUser')
      .where('(t.sender_wallet_id = :walletId OR t.receiver_wallet_id = :walletId)', { walletId: wallet.id })
      .orderBy('t.created_at', 'DESC');

    if (query.type) qb.andWhere('t.type = :type', { type: query.type });
    if (query.status) qb.andWhere('t.status = :status', { status: query.status });

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    qb.skip((page - 1) * limit).take(limit);

    const [rows, total] = await qb.getManyAndCount();

    const data = rows.map((t) => {
      let direction: 'sent' | 'received' | 'deposit';
      let counterparty: string | null;

      if (t.type === 'deposit') {
        direction = 'deposit';
        counterparty = null;
      } else if (t.senderWalletId === wallet.id) {
        direction = 'sent';
        counterparty = t.receiverWallet?.user?.email ?? null;
      } else {
        direction = 'received';
        counterparty = t.senderWallet?.user?.email ?? null;
      }

      return {
        id: t.id,
        type: t.type,
        amount: t.amount,
        status: t.status,
        direction,
        counterparty,
        createdAt: t.createdAt,
      };
    });

    return { data, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  private isUniqueViolation(err: unknown): boolean {
    return typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505';
  }
}
