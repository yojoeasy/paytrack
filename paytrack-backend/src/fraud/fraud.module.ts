import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from '../common/database/entities';
import { FraudService } from './fraud.service';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  providers: [FraudService],
  exports: [FraudService],
})
export class FraudModule {}
