# Dar Lys — MERN Stack

This project has been migrated from **Supabase (PostgreSQL + Edge Functions)** to a classic **MERN** architecture:

| Layer | Technology |
|-------|------------|
| **M**ongoDB | All data (tenants, rooms, bookings, locks, surveys, etc.) |
| **E**xpress | REST API in `server/` |
| **R**eact | Existing Vite + TypeScript + Tailwind client in `src/` |
| **N**ode.js | API runtime (`tsx` in dev, compiled JS in prod) |

## Quick start

### 1. MongoDB

Install and run MongoDB locally, or use [MongoDB Atlas](https://www.mongodb.com/atlas).

```bash
# default connection
mongodb://127.0.0.1:27017/darlys
```

### 2. API server

```bash
cd server
cp .env.example .env
npm install
npm run seed    # Dar Lys tenant + rooms (1500 / 2300 / 3500 MAD)
npm run dev     # http://localhost:5000
```

### 3. React client

From the project root:

```bash
npm install
npm run dev     # http://localhost:8080 — proxies /api → :5000
```

Or run both together:

```bash
npm run dev:all
```

### 4. First admin user

Visit `/admin/bootstrap` or call:

```bash
curl -X POST http://localhost:5000/api/auth/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@darlys.ma","password":"yourpassword"}'
```

Then sign in at `/admin/login`.

## API map (replaces Supabase)

| Former Supabase | MERN endpoint |
|-----------------|---------------|
| `supabase.auth` | `POST /api/auth/login`, `GET /api/auth/me` |
| `admin-bootstrap` edge fn | `POST /api/auth/bootstrap` |
| `rooms` table | `GET/POST/PATCH /api/rooms` |
| `check-availability` | `POST /api/availability/check` |
| `reservation_locks` | `POST/DELETE /api/availability/locks` |
| `get_room_unavailable_ranges` | `GET /api/rooms/:id/unavailable-ranges` |
| `bookings` | `GET/POST/PATCH/DELETE /api/bookings` |
| `create-checkout` | `POST /api/bookings/checkout` |
| `stripe-webhook` | `POST /api/payments/webhook` |
| `process-refund` | `POST /api/bookings/:id/refund` |
| `concierge-ai` | `POST /api/concierge` |
| `tenants` / `public_tenants` | `GET /api/tenants/public/:slug` |
| Survey photo storage | `POST /api/upload/survey-photo` |

## Environment variables

**Server** (`server/.env`): see `server/.env.example` — MongoDB URI, JWT secret, Stripe keys, Lovable AI key for concierge.

**Client** (optional `.env`): `VITE_API_URL` — defaults to `/api` (Vite proxy in development).

## What stayed the same

- All public pages, booking flow, admin dashboard, multi-tenant branding, concierge widget, and Stripe checkout UX.
- Snake_case API responses match the former Supabase shape (`price_per_night`, `tenant_id`, etc.).

## Production notes

1. Build client: `npm run build` → serve `dist/` via nginx or Express static.
2. Build server: `cd server && npm run build && npm start`.
3. Point Stripe webhook to `https://your-domain/api/payments/webhook`.
4. Set `CLIENT_URL` and `JWT_SECRET` in production.

The legacy `supabase/` folder is kept for reference but is no longer used at runtime.
