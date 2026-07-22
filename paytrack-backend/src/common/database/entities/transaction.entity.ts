import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Wallet } from './wallet.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { bigintTransformer } from '../bigint.transformer';

export type TransactionStatus = 'pending' | 'success' | 'failed' | 'flagged';
export type TransactionType = 'transfer' | 'deposit';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'sender_wallet_id', nullable: true })
  senderWalletId: string | null;

  @ManyToOne(() => Wallet, { nullable: true })
  @JoinColumn({ name: 'sender_wallet_id' })
  senderWallet: Wallet | null;

  @Column({ name: 'receiver_wallet_id' })
  receiverWalletId: string;

  @ManyToOne(() => Wallet)
  @JoinColumn({ name: 'receiver_wallet_id' })
  receiverWallet: Wallet;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  amount: number;

  @Column({ default: 'pending' })
  status: TransactionStatus;

  @Column()
  type: TransactionType;

  @Column({ name: 'idempotency_key', unique: true, nullable: true })
  idempotencyKey: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => LedgerEntry, (entry) => entry.transaction)
  ledgerEntries: LedgerEntry[];
}
