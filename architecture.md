# PayTrack — Architecture

## 1. High-level architecture

```
┌─────────────────┐         ┌──────────────────────┐         ┌────────────┐
│   Next.js App    │  HTTP   │      NestJS API       │  SQL    │ PostgreSQL │
│  (Tailwind UI)    │ ─────▶ │  (Auth, Wallets,      │ ─────▶ │  (source of │
│                   │ ◀───── │   Transactions)        │ ◀───── │   truth)    │
└─────────────────┘  JSON   └──────────┬─────────────┘         └────────────┘
                                        │
                                        │ token blacklist,
                                        │ rate limit counters
                                        ▼
                                  ┌───────────┐
                                  │   Redis    │
                                  └───────────┘
```

## 2. Backend module structure

```
src/
├── auth/           → signup, login, JWT strategy, refresh, logout
├── users/           → user profile
├── wallets/         → balance, deposit
├── transactions/     → send/receive, ledger entries, locking logic
├── fraud/            → rule-based flagging
├── common/
│   ├── guards/       → JwtAuthGuard, ThrottlerGuard
│   ├── interceptors/  → logging, response formatting
│   ├── filters/       → global exception filter
│   └── database/      → TypeORM config, entities
```

## 3. Request flow: sending money (the critical path)

1. Client sends `POST /transactions/transfer` with JWT access token, recipient, amount, and an `idempotencyKey`
2. `JwtAuthGuard` validates the token (and checks it isn't blacklisted in Redis)
3. `ThrottlerGuard` checks the request isn't exceeding rate limits
4. `TransactionsService` opens a TypeORM `queryRunner` transaction:
   - Locks the sender's wallet row (`pessimistic_write`)
   - Verifies sufficient balance
   - Debits sender, credits receiver
   - Creates a `Transaction` record
   - Creates two `LedgerEntry` records (debit + credit) — the immutable audit trail
   - Runs fraud rules; sets status to `success` or `flagged`
   - Commits the transaction (or rolls back entirely on any failure)
5. Response returned to client with the transaction outcome

This flow is why the design uses a relational database with explicit transactions rather than a simpler data store — every step must succeed together or not at all.

## 4. Auth token lifecycle

```
Login ─▶ issue access token (15 min) + refresh token (7 days, hashed in DB)
Access token expires ─▶ client calls /auth/refresh with refresh token
  ─▶ server checks refresh token isn't revoked/expired ─▶ issues new access token
Logout ─▶ refresh token marked revoked in DB + blacklisted in Redis until natural expiry
```

## 5. Security layers
- Argon2id password hashing at signup
- JWT short-lived access tokens limit exposure if a token leaks
- Redis-backed rate limiting on `/auth/login` and `/auth/signup`
- Row-level locking prevents double-spend race conditions
- Idempotency keys prevent duplicate transfers from network retries
- All monetary values stored as integers (no float rounding errors)

## 6. Deployment notes (future, out of MVP scope)
- Move `synchronize: true` to proper TypeORM migrations before any production deployment
- Add HTTPS termination, environment-based secrets management
- Consider horizontal scaling of the NestJS API behind a load balancer, with Redis as the shared rate-limit/session store
