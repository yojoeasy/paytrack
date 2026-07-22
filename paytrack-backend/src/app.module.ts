import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User, Wallet, Transaction, LedgerEntry, RefreshToken } from './common/database/entities';
import { RedisModule } from './common/redis/redis.module';
import { ThrottlingModule } from './common/throttling/throttling.module';
import { UsersModule } from './users/users.module';
import { WalletsModule } from './wallets/wallets.module';
import { AuthModule } from './auth/auth.module';
import { TransactionsModule } from './transactions/transactions.module';
import { FraudModule } from './fraud/fraud.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        entities: [User, Wallet, Transaction, LedgerEntry, RefreshToken],
        synchronize: true, // dev only — see architecture.md deployment notes for migrations before prod
      }),
    }),
    RedisModule,
    ThrottlingModule,
    UsersModule,
    WalletsModule,
    AuthModule,
    TransactionsModule,
    FraudModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
