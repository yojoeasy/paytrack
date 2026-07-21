# PayTrack — Product Requirements Document (PRD)

## 1. Overview
PayTrack is a mini digital wallet and payment system (similar in concept to Paytm/PhonePe) built as a learning project to gain hands-on experience with FinTech-relevant backend engineering: atomic transactions, ledger-based accounting, secure authentication, and basic fraud detection.

## 2. Goals
- Learn how real fintech systems safely move money between accounts
- Build a portfolio project that demonstrates backend depth (not just CRUD)
- Practice full-stack integration between a Next.js frontend and a NestJS API

## 3. Target User
A single demo user persona: an individual with a digital wallet who can deposit money and send it to other registered users.

## 4. Core Features (MVP scope)

| # | Feature | Description |
|---|---|---|
| 1 | Signup / Login | Email + password auth, JWT-based sessions |
| 2 | Wallet creation | Auto-created on signup, starting balance ₹0 |
| 3 | Add money (deposit) | Simulated top-up, no real payment gateway |
| 4 | Send money (transfer) | Atomic transfer between two users' wallets |
| 5 | Transaction history | Paginated list with filters (sent/received/deposits) |
| 6 | Basic fraud flagging | Large amounts or rapid repeated transfers get flagged |
| 7 | Logout / session revocation | Refresh token revoked + blacklisted |

## 5. Out of Scope (for MVP)
- Real payment gateway integration (Stripe/Razorpay)
- KYC / identity verification
- Multi-currency support
- Admin panel
- Mobile app (web only)

## 6. User Stories

- As a user, I want to sign up and log in securely, so my account and money are protected.
- As a user, I want to see my current balance clearly on a dashboard.
- As a user, I want to add money to my wallet, so I have funds to send.
- As a user, I want to send money to another user, so I can complete a payment.
- As a user, I want to see my transaction history, so I can track where my money went.
- As a user, I want the system to prevent me from sending more money than I have.
- As a system, unusually large or rapid transactions should be flagged for review rather than silently approved.

## 7. Success Criteria
- A user can sign up, deposit money, send money to another user, and see accurate balances and transaction history — with no data loss or incorrect balances even under concurrent transfer requests.
- Passwords and tokens are handled securely (hashed, rotated, revocable).
- The project demonstrates understanding of atomicity, idempotency, and ledger-based accounting when discussed in an interview.

## 8. Non-Functional Requirements
- **Correctness over speed**: money-related operations must be atomic and consistent, even if slightly slower.
- **Security**: no plaintext passwords, no floating-point money storage, rate-limited auth endpoints.
- **Auditability**: every balance change must be traceable via an immutable ledger entry.

## 9. Related Documents
- `tech.md` — technology stack and rationale
- `architecture.md` — system architecture
- `database-design.md` — schema and data model
- `api-design.md` — API endpoint specification
- `plan.md` — phased build plan with checkpoints
