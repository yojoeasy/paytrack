# PayTrack — Build Plan

Phased, checkpoint-driven plan for building PayTrack. See `local-environment-setup.md` for installing PostgreSQL/Redis without Docker, and `tech.md` / `architecture.md` / `database-design.md` / `api-design.md` for supporting detail.

---

## Phase 0 — Prerequisites
```bash
node -v   # v18+
npm i -g @nestjs/cli
```
Install and start PostgreSQL and Redis locally (see `local-environment-setup.md`).

---

## Phase 1 — Backend project setup
1. `nest new paytrack-backend`
2. Install: `@nestjs/typeorm typeorm pg @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt argon2 class-validator class-transformer ioredis @nestjs-modules/ioredis @nestjs/throttler`
3. Create `.env` with `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REDIS_URL`
4. Wire `ConfigModule` and `TypeOrmModule.forRootAsync()`

✅ Checkpoint: app boots with no DB connection errors.

---

## Phase 2 — Database entities
Build in order: `User` → `Wallet` → `Transaction` → `LedgerEntry` → `RefreshToken` (see `database-design.md` for full schema).

✅ Checkpoint: all 5 tables exist in Postgres with correct columns.

---

## Phase 3 — Auth module
1. Signup: validate → Argon2id hash → save user → create wallet in same flow
2. Login: verify password → issue access + refresh tokens
3. JWT strategy + `JwtAuthGuard`
4. Refresh endpoint with rotation
5. Logout: revoke + blacklist in Redis

✅ Checkpoint: signup → login → protected route → refresh → logout → old token rejected.

---

## Phase 4 — Wallet module
1. Get balance (protected)
2. Deposit endpoint — updates balance + creates transaction + ledger entry

✅ Checkpoint: deposit via API updates balance and creates correct records.

---

## Phase 5 — Transfer module (core)
1. Basic transfer logic inside a `queryRunner` transaction
2. Add row-level lock (`pessimistic_write`) on sender wallet
3. Balance check inside the locked transaction
4. Idempotency key support

✅ Checkpoint: 10 simultaneous transfer requests from the same wallet — balance never goes negative, no duplication.

---

## Phase 6 — Redis: rate limiting + token blacklist
1. `@nestjs/throttler` with Redis store on auth endpoints
2. Blacklist refresh tokens on logout via `ioredis`
3. Check blacklist in JWT strategy

✅ Checkpoint: logout, then reused refresh token is rejected.

---

## Phase 7 — Basic fraud flagging
1. Flag transactions above a threshold amount
2. Flag rapid repeated transfers from the same wallet

✅ Checkpoint: large transfer gets `flagged` status instead of `success`.

---

## Phase 8 — Frontend (Next.js + Tailwind)
1. `npx create-next-app@latest paytrack-frontend --typescript --tailwind`
2. Login/signup pages calling backend auth endpoints
3. Protected dashboard route
4. Dashboard screen — balance, add money / send money buttons, recent activity
5. Add money screen
6. Send money screen
7. Transaction history screen with filters + pagination

✅ Checkpoint: full flow works end-to-end across two test users.

---

## Timeline

| Phase | Focus | Time |
|---|---|---|
| 0–1 | Setup + DB connection | Day 1 |
| 2 | Entities | Day 1–2 |
| 3 | Auth | Day 3–5 |
| 4 | Wallet | Day 5–6 |
| 5 | Transfer + locking | Day 7–10 |
| 6 | Redis | Day 11–12 |
| 7 | Fraud rules | Day 13 |
| 8 | Frontend | Day 14–18 |

---

## Definition of done (MVP)
- A user can sign up, log in, deposit money, send money to another user, and view transaction history
- Concurrent transfer requests never corrupt balances
- Passwords and tokens are handled securely per `architecture.md`
- All monetary values stored and calculated as integers, never floats
