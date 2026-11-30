# ColorPlay — Virtual Coin Colour Prediction Platform

A complete, production-shaped colour prediction gaming application built with **Next.js App Router, TypeScript, Tailwind CSS, native MongoDB driver, secure JWT sessions, Server Actions and Socket.IO**.

> ⚠️ **Demo only.** Everything uses virtual coins. There are no deposits, withdrawals, real-money bets or cash prizes. Results are generated server-side with Node's cryptographic random generator.

---

## What is implemented

### Player panel
- Registration, login, logout, password change, profile editing
- Premium dark gaming dashboard with live countdown and game board
- Red / Green / Violet colour prediction with 60-second rounds
- Virtual coin wallet, welcome bonus and daily check-in bonus
- Prediction history with filters, complete transaction ledger
- Result timeline, 7-day coin-flow chart, leaderboard

### Admin panel
- Separate admin portal with its own login
- Dashboard analytics (players, rounds, pool, payouts, 14-day charts, result distribution)
- User management (search, suspend/activate, coin adjustments)
- Game round management (manual settle, create round)
- Platform-wide transaction history with search
- Game configuration (duration, bet limits, bonuses, probabilities, multipliers, maintenance mode)
- Persistent admin activity log

### Game engine
- Automatic round creation — a new round opens as soon as the previous one settles
- Server-side cryptographic draws (`crypto.randomInt`), weighted by admin configuration
- Automatic settlement every second from the Node server process
- Idempotent, atomic settlement: predictions are claimed with conditional updates before crediting, so a crash or double tick cannot pay twice
- Server-side validation of user, balance, round state, bet limits and **duplicate predictions**
- Real-time `round:new`, `round:result`, `round:updated` and wallet events over Socket.IO

### Demo QR coin top-up
- Player page `/buy-coins`: choose a virtual coin pack, generate a **demo QR** and confirm to receive free coins.
- The QR encodes only a local demo reference (`COLORPLAY-DEMO|ORDER:…|NO-REAL-MONEY`) — **no UPI ID, bank account, card or payment gateway**.
- Orders are stored in `coinOrders`, visible to admins at `/admin/orders`. Confirming twice is prevented, and every credit is written to the transaction ledger.

### Database
Collections: `users`, `gameRounds`, `predictions`, `transactions`, `adminLogs`, `coinOrders`, `settings`.
Two interchangeable backends behind one repository interface:

| Mode | When | Storage |
| --- | --- | --- |
| MongoDB Atlas | `MONGODB_URI` is set | Native `MongoClient` with indexes and multi-document transactions |
| Local fallback | `MONGODB_URI` is empty | Persistent, atomic JSON store at `.data/db.json` |

Both backends are exercised by the same service layer and test suite.

---

## Quick start

```bash
pnpm install
cp .env.example .env.local     # already present with safe local defaults
pnpm dev                       # http://localhost:3000 (or PORT from .env.local)
```

The current `.env.local` runs on **port 3100** because another project uses port 3000 on this device.

Default administrator (change before exposing the app):

```
Email:    admin@colorplay.game
Password: Admin@12345
```

Production:

```bash
pnpm build
pnpm start
```

Checks:

```bash
pnpm typecheck
pnpm test:smoke      # 31 end-to-end service checks with an isolated DB
curl http://localhost:3100/health
```

---

## Switching to MongoDB Atlas (free M0 tier)

1. Create a free cluster at <https://www.mongodb.com/atlas>.
2. Add a database user and allow your IP (or `0.0.0.0/0` for testing).
3. Get the `mongodb+srv://…` connection string.
4. Edit `.env.local`:

```env
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/colorprediction?retryWrites=true&w=majority
MONGODB_DB=colorprediction
```

5. Restart the server. Required indexes and the seed admin/round are created automatically.

No code changes are needed — the same `MongoClient` repository is used.

---

## Architecture

```
app/
  actions/            Server Actions (auth, game, admin) — the only mutation entry points
  (user)/             Player pages: dashboard, game, history, wallet, profile, leaderboard
  (admin)/admin/      Admin pages: overview, users, rounds, transactions, config, logs
components/           UI shell, game board, tables, charts, forms, socket provider
lib/
  auth.ts             Session helpers; JWT + live account status verification
  security.ts         bcrypt, jose JWT, crypto.randomInt, IDs
  db/                 Repository interface + MongoClient and local-store adapters, seeding
  game/round.ts       Round creation and lifecycle helpers
  services/           Business logic (auth, game engine, wallet, admin)
  realtime.ts         Bridge from services/server actions to the Socket.IO server
  validation.ts       Zod schemas shared by actions and services
server.mjs            Next.js + Socket.IO + 1-second settlement scheduler in one process
scripts/smoke-test.mts End-to-end service test
```

**Security rules enforced:** wallet balances and results are never read from client input; every mutation re-reads the user and round server-side; httpOnly SameSite cookies; bcrypt password hashes; role checks on every admin action; unique index + conditional claim for one prediction per player per round.

---

## Deployment notes

This app needs a **persistent Node process** for Socket.IO and the settlement scheduler (Render, Railway, Fly.io, a VPS, etc.). It is not compatible with pure serverless platforms such as Vercel without splitting the realtime server out. Set `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SOCKET_CORS_ORIGIN` and `PORT` in the host environment.

---

## License / disclaimer

Demo software for entertainment. No real-money gambling functionality is included or supported.
