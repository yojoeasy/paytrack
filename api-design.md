# PayTrack — API Design

Base URL (dev): `http://localhost:3000`

All protected routes require header: `Authorization: Bearer <access_token>`

---

## Auth

### POST `/auth/signup`
Creates a user and their wallet (balance 0).

**Body**
```json
{ "email": "user@example.com", "password": "min8chars", "fullName": "Rahul Kumar" }
```
**Response 201**
```json
{ "user": { "id": "uuid", "email": "user@example.com" }, "accessToken": "...", "refreshToken": "..." }
```

### POST `/auth/login`
**Body**
```json
{ "email": "user@example.com", "password": "min8chars" }
```
**Response 200**: same shape as signup.

### POST `/auth/refresh`
**Body**
```json
{ "refreshToken": "..." }
```
**Response 200**
```json
{ "accessToken": "..." }
```

### POST `/auth/logout` *(protected)*
Revokes the refresh token and blacklists it in Redis.
**Response 204**

---

## Wallet

### GET `/wallets/me` *(protected)*
**Response 200**
```json
{ "balance": 245000, "currency": "INR" }
```
Note: balance returned in smallest currency unit (paise); frontend formats to decimal.

### POST `/wallets/deposit` *(protected)*
**Body**
```json
{ "amount": 50000 }
```
**Response 201**
```json
{ "transactionId": "uuid", "newBalance": 295000, "status": "success" }
```

---

## Transactions

### POST `/transactions/transfer` *(protected)*
**Body**
```json
{
  "recipientEmail": "jane@test.com",
  "amount": 20000,
  "idempotencyKey": "client-generated-uuid",
  "note": "optional"
}
```
**Response 201**
```json
{ "transactionId": "uuid", "status": "success", "newBalance": 275000 }
```
**Possible status values**: `success`, `flagged`, `failed`
**Error responses**:
- `400` — insufficient balance
- `409` — duplicate idempotency key (request already processed)
- `404` — recipient not found

### GET `/transactions?type=&status=&page=&limit=` *(protected)*
Returns paginated transaction history for the current user.
**Response 200**
```json
{
  "data": [
    { "id": "uuid", "type": "transfer", "amount": 20000, "status": "success", "direction": "sent", "counterparty": "jane@test.com", "createdAt": "..." }
  ],
  "page": 1,
  "totalPages": 4
}
```

---

## Standard error shape

```json
{ "statusCode": 400, "message": "Insufficient balance", "error": "Bad Request" }
```

## Rate limits (via Redis + `@nestjs/throttler`)
| Endpoint | Limit |
|---|---|
| `/auth/login` | 5 requests / 15 min per IP |
| `/auth/signup` | 5 requests / 15 min per IP |
| `/transactions/transfer` | 20 requests / min per user |
