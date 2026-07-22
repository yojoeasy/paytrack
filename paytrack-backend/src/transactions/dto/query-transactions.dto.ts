import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import type { TransactionStatus, TransactionType } from '../../common/database/entities/transaction.entity';

export class QueryTransactionsDto {
  @IsOptional()
  @IsIn(['transfer', 'deposit'])
  type?: TransactionType;

  @IsOptional()
  @IsIn(['pending', 'success', 'failed', 'flagged'])
  status?: TransactionStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20;
}
