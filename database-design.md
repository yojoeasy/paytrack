# PayTrack — Database Design

## Entity relationship overview

```
User (1) ──── (1) Wallet (1) ──── (N) LedgerEntry
                    │
                    │ sender/receiver
                    ▼
                Transaction (1) ──── (2) LedgerEntry

User (1) ──── (N) RefreshToken
```

## Tables

### users
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | `gen_random_uuid()` |
| email | VARCHAR(255) | unique, not null |
| password_hash | TEXT | Argon2id hash, never plaintext |
| full_name | VARCHAR(255) | |
| created_at | TIMESTAMPTZ | default now() |

### wallets
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK → users.id) | unique — one wallet per user |
| balance | BIGINT | smallest currency unit (e.g. paise), never float |
| currency | VARCHAR(3) | default 'INR' |
| created_at | TIMESTAMPTZ | default now() |

### transactions
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| sender_wallet_id | UUID (FK → wallets.id) | nullable for deposits |
| receiver_wallet_id | UUID (FK → wallets.id) | |
| amount | BIGINT | |
| status | VARCHAR(20) | pending / success / failed / flagged |
| type | VARCHAR(20) | transfer / deposit |
| idempotency_key | VARCHAR(255) | unique, prevents duplicate retries |
| created_at | TIMESTAMPTZ | default now() |

### ledger_entries
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| transaction_id | UUID (FK → transactions.id) | |
| wallet_id | UUID (FK → wallets.id) | |
| entry_type | VARCHAR(10) | 'debit' or 'credit' |
| amount | BIGINT | |
| balance_after | BIGINT | snapshot for audit purposes |
| created_at | TIMESTAMPTZ | default now() |

**Why a separate ledger table?** The `transactions` table records *what happened* (intent + outcome). The `ledger_entries` table is the *accounting record* — a double-entry style, append-only log. Balances should always be derivable from summing ledger entries; entries are never edited or deleted, only added. This is the same principle real accounting and fintech systems use.

### refresh_tokens
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK → users.id) | |
| token_hash | TEXT | store a hash, never the raw token |
| expires_at | TIMESTAMPTZ | |
| revoked | BOOLEAN | default false |

## Key design decisions

1. **BIGINT for money, never FLOAT/DECIMAL with rounding assumptions** — avoids floating-point precision bugs. Format to decimal only at the display layer.
2. **Row-level locking on wallets during transfers** — `SELECT ... FOR UPDATE` (via TypeORM's `.setLock('pessimistic_write')`) prevents two simultaneous transfers from reading a stale balance.
3. **Idempotency key on transactions** — a unique constraint means a retried request with the same key is rejected instead of double-processed.
4. **Immutable ledger** — entries are insert-only. If a correction is needed, a new reversing entry is added, not an edit to history. This preserves a full audit trail.
5. **Indexes to add** (for performance, add once data grows):
   - `transactions(sender_wallet_id, created_at)`
   - `transactions(receiver_wallet_id, created_at)`
   - `ledger_entries(wallet_id, created_at)`
   - `refresh_tokens(user_id)`

## Raw SQL (reference)

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) UNIQUE,
  balance BIGINT DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'INR',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_wallet_id UUID REFERENCES wallets(id),
  receiver_wallet_id UUID REFERENCES wallets(id),
  amount BIGINT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  type VARCHAR(20) NOT NULL,
  idempotency_key VARCHAR(255) UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES transactions(id),
  wallet_id UUID REFERENCES wallets(id),
  entry_type VARCHAR(10) NOT NULL,
  amount BIGINT NOT NULL,
  balance_after BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN DEFAULT false
);
```
