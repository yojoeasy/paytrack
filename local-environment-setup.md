# PayTrack — local environment setup (PostgreSQL + Redis, no Docker)

This guide covers installing PostgreSQL and Redis natively on your system instead of using Docker.

---

## PostgreSQL

### Windows
1. Download the installer from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/)
2. Run it — it will ask you to set a password for the `postgres` superuser (remember this password)
3. Keep the default port `5432`
4. After install, open **pgAdmin** (bundled with the installer) or use `psql` from the Start menu to connect

### macOS
```bash
brew install postgresql@16
brew services start postgresql@16
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Create the database (all OS, via terminal/psql)
```bash
psql -U postgres
```
Then inside the psql prompt:
```sql
CREATE DATABASE paytrack;
\q
```

---

## Redis

### Windows
Redis doesn't officially support Windows. Two good options:
1. **WSL2** (recommended) — install Ubuntu via WSL, then run the Linux install steps below inside it
2. **Memurai** — a Redis-compatible Windows port, download from [memurai.com](https://www.memurai.com/)

### macOS
```bash
brew install redis
brew services start redis
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

### Verify Redis is running (any OS)
```bash
redis-cli ping
```
Should return `PONG`.

---

## Update your `.env`

Since both services run on `localhost` (no Docker container hostnames involved), your `.env` looks like this:

```
DATABASE_URL=postgresql://postgres:your_postgres_password@localhost:5432/paytrack
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
REDIS_URL=redis://localhost:6379
```

Replace `your_postgres_password` with the password you set during PostgreSQL installation.

---

## Quick troubleshooting

| Issue | Fix |
|---|---|
| `psql: command not found` | Add PostgreSQL's `bin` folder to your system PATH |
| Connection refused on port 5432 | Confirm the PostgreSQL service is running (`sudo systemctl status postgresql` on Linux, or check Services on Windows) |
| `redis-cli ping` hangs or fails | Confirm Redis service is running (`sudo systemctl status redis-server` on Linux, or check Memurai/WSL on Windows) |
| Wrong password error | Reset via `ALTER USER postgres PASSWORD 'newpassword';` inside `psql` |
