# PayTrack — Tech Stack

## Frontend
| Tool | Purpose |
|---|---|
| Next.js | React framework, SSR for dashboard pages |
| Tailwind CSS | Utility-first styling |
| TypeScript | Type safety across the frontend |

## Backend
| Tool | Purpose |
|---|---|
| NestJS | Modular Node.js backend framework (DI, guards, interceptors) |
| TypeORM | ORM for PostgreSQL, native support for row-level locking |
| PostgreSQL | Relational database — chosen for ACID compliance (critical for money) |
| Redis | Rate limiting + refresh token blacklist |

## Auth & Security
| Tool | Purpose |
|---|---|
| JWT (`@nestjs/jwt`, `passport-jwt`) | Access + refresh token based sessions |
| Argon2id | Password hashing (OWASP-recommended, stronger than bcrypt) |
| class-validator / class-transformer | DTO validation and sanitization |
| `@nestjs/throttler` | Rate limiting on sensitive endpoints |

## Why these choices

**PostgreSQL over NoSQL**: Money operations need strong consistency guarantees (ACID). Relational databases with row-level locking are the standard choice for ledger-based systems.

**TypeORM over Prisma**: TypeORM has official NestJS integration (`@nestjs/typeorm`) and first-class support for `SELECT ... FOR UPDATE` style row locking via `.setLock('pessimistic_write')`, which is central to preventing race conditions during transfers.

**Argon2id over bcrypt**: Winner of the Password Hashing Competition, currently recommended by OWASP over bcrypt for new projects.

**Redis over in-memory storage**: Rate limiting and token blacklisting need to survive server restarts and work across multiple server instances in production — Redis handles both cleanly.

**Storing money as `bigint`, not float**: Floating-point arithmetic causes rounding errors in financial calculations. Money is stored as an integer in the smallest currency unit (e.g. paise) and only formatted as decimal for display.

## Environment
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Signing secret for short-lived access tokens |
| `JWT_REFRESH_SECRET` | Signing secret for long-lived refresh tokens |
| `REDIS_URL` | Redis connection string |

See `local-environment-setup.md` for installing PostgreSQL and Redis without Docker.
