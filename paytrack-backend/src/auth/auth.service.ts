import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { hash, verify } from '@node-rs/argon2';
import { randomBytes, createHash, randomUUID } from 'crypto';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from '../common/redis/redis.module';
import { User, RefreshToken } from '../common/database/entities';
import { UsersService } from '../users/users.service';
import { WalletsService } from '../wallets/wallets.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly usersService: UsersService,
    private readonly walletsService: WalletsService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(RefreshToken) private readonly refreshTokenRepo: Repository<RefreshToken>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async signup(dto: SignupDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new ConflictException('Email already registered');

    // @node-rs/argon2 defaults to Argon2id, the OWASP-recommended variant (see tech.md)
    const passwordHash = await hash(dto.password);

    const user = await this.dataSource.transaction(async (manager) => {
      const newUser = manager.create(User, { email: dto.email, passwordHash, fullName: dto.fullName });
      await manager.save(newUser);
      await this.walletsService.createForUser(newUser.id, manager);
      return newUser;
    });

    const tokens = await this.issueTokens(user);
    return { user: { id: user.id, email: user.email }, ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await verify(user.passwordHash, dto.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const tokens = await this.issueTokens(user);
    return { user: { id: user.id, email: user.email }, ...tokens };
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const row = await this.refreshTokenRepo.findOne({ where: { tokenHash } });

    if (!row || row.revoked || row.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.usersService.findById(row.userId);
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    const accessToken = this.signAccessToken(user);
    return { accessToken };
  }

  async logout(payload: JwtPayload) {
    await this.refreshTokenRepo.update({ userId: payload.sub, revoked: false }, { revoked: true });

    const remainingSeconds = payload.exp ? payload.exp - Math.floor(Date.now() / 1000) : 0;
    if (remainingSeconds > 0) {
      await this.redis.set(`bl:access:${payload.jti}`, '1', 'EX', remainingSeconds);
    }
  }

  private async issueTokens(user: User) {
    const accessToken = this.signAccessToken(user);

    const rawRefreshToken = randomBytes(40).toString('hex');
    const refreshTokenEntity = this.refreshTokenRepo.create({
      userId: user.id,
      tokenHash: this.hashRefreshToken(rawRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      revoked: false,
    });
    await this.refreshTokenRepo.save(refreshTokenEntity);

    return { accessToken, refreshToken: rawRefreshToken };
  }

  private signAccessToken(user: User): string {
    const payload: JwtPayload = { sub: user.id, email: user.email, jti: randomUUID() };
    return this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: '15m',
    });
  }

  private hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }
}
