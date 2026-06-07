# HYDRAA Inventory Management System — Fixed & Enhanced

> Hyderabad Disaster Response and Assets Management Authority
> Government of Telangana

---

## What Was Fixed & Added

### 🐛 Bug Fixes

| # | Location | Bug | Fix |
|---|----------|-----|-----|
| 1 | `movements.ts` POST | "Out" movement used `Math.max(0, qty - demand)` — silently succeeded even when stock was insufficient, corrupting inventory counts | Now returns `400` with a clear error when stock < requested quantity |
| 2 | `movements.ts` POST | `quantity <= 0` was never validated — zero-quantity movements could be recorded | Added explicit `quantity > 0` validation |
| 3 | `movements.ts` POST | Stock update and movement insert were not atomic — a crash between the two calls left data inconsistent | Wrapped both operations in a **Drizzle transaction** |
| 4 | `items.ts` POST | Item insert + initial movement insert were not atomic | Wrapped in a **transaction** |
| 5 | `items.ts` PATCH | Quantity update + movement delta record were not atomic | Wrapped in a **transaction** |
| 6 | `outwards.ts` POST | Stock deduction + movement + outward record were not atomic; no row-level lock, so two concurrent requests for the same item could both pass the stock check and over-dispatch | Wrapped in a **transaction** with `FOR UPDATE` row lock |
| 7 | `outwards.ts` | `id` validation used `Number.isInteger(id)` which returns `true` for `0`; IDs ≤ 0 would hit the DB and return 404 instead of 400 | Added `id <= 0` guard |
| 8 | `app.ts` | No global error handler — unhandled promise rejections caused Express to hang or crash with no response sent to the client | Added proper `(err, req, res, next)` error handler |
| 9 | `app.ts` | `cors()` was configured with open `*` origins | Now reads `CORS_ORIGIN` env variable; falls back to `*` only if unset |
| 10 | All routes | No authentication — any network client could read or modify all inventory data | **JWT authentication** added (see below) |

---

### 🔐 Authentication Added

**Backend** (`artifacts/api-server`):

- **`src/middleware/auth.ts`** — JWT verify middleware (`requireAuth`) and role guard factory (`requireRole`)
- **`src/routes/auth.ts`** — `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/register` (admin only), `POST /api/auth/change-password`
- **`src/routes/users.ts`** — `GET/PATCH/DELETE /api/users` (admin only)
- **`src/routes/index.ts`** — `requireAuth` is applied globally to all routes except `/health` and `/auth/login`
- **Rate limiting** via `express-rate-limit`: 500 req/15 min globally, 20 req/15 min on `/auth/login`
- **Security headers** via `helmet`
- New dependencies: `jsonwebtoken`, `bcryptjs`, `express-rate-limit`, `helmet`

**Frontend** (`artifacts/inventory`):

- **`src/lib/auth-context.tsx`** — React Context that stores JWT in `localStorage`, exposes `login()`, `logout()`, `user`, `canWrite`, `isAdmin`
- **`src/pages/login.tsx`** — HYDRAA-branded sign-in page
- **`src/App.tsx`** — Auth guard: renders `<LoginPage>` if unauthenticated; `QueryClient` injects `Authorization: Bearer <token>` header on every API request
- **`src/components/layout.tsx`** — User avatar, role badge, and sign-out button added to sidebar and topbar

**Roles:**

| Role | Permissions |
|------|-------------|
| `admin` | Full access including user management and deleting items/outwards |
| `operator` | Can create/update items, movements, outwards; cannot delete or manage users |
| `viewer` | Read-only access — GET endpoints only |

---

### 🏗️ Database

- **`lib/db/users.ts`** — New `users` table schema (Drizzle)
- **`migration-add-users.sql`** — Run once against your existing database to add the table
- **`scripts/seed-admin.ts`** — Creates/resets the admin user; accepts `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_FULLNAME` env vars

---

## Setup

### 1. Add required env variables

```env
# .env (api-server)
PORT=3000
DATABASE_URL=postgres://...
JWT_SECRET=your-very-long-random-secret-here
CORS_ORIGIN=https://your-frontend-domain.com
```

### 2. Run the migration

```bash
psql $DATABASE_URL < migration-add-users.sql
```

Or use Drizzle push after adding the users table to `lib/db/src/schema/index.ts`:

```bash
pnpm --filter @workspace/db run push
```

### 3. Seed the admin user

```bash
ADMIN_PASSWORD="StrongPass@2024" pnpm --filter @workspace/scripts run seed-admin
```

### 4. Install new dependencies

```bash
cd artifacts/api-server
pnpm add jsonwebtoken bcryptjs express-rate-limit helmet
pnpm add -D @types/jsonwebtoken @types/bcryptjs
```

```bash
cd artifacts/inventory
# No new runtime deps — auth-context.tsx uses fetch directly
```

### 5. Start as normal

```bash
pnpm run build
pnpm --filter @workspace/api-server run start
```

---

## Default Credentials

| Username | Password | Role |
|----------|----------|------|
| `admin` | `Admin@1234` | admin |
| `operator` | `Operator@123` | operator |

**Change these immediately after deployment.**

---

## Additional Recommendations

1. **HTTPS** — Always run behind TLS in production (nginx/Caddy reverse proxy)
2. **Rotate JWT_SECRET** — Use a 64-character random string; rotate periodically
3. **Audit log** — Add an `audit_logs` table to record every write action with `userId`, `action`, `entityType`, `entityId`, `at`
4. **Refresh tokens** — Current JWTs expire in 8 h; consider implementing a refresh-token flow for longer sessions
5. **Email notifications** — Alert admins when stock drops below reorder level (nodemailer + cron)
6. **CSV export** — Add `GET /api/items.csv` for offline reporting
7. **Input length limits** — Add max-length constraints to text fields in Zod schemas to prevent abuse
