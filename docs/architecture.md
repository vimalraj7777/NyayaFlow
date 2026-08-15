# NyayaFlow — Architecture

## Overview

NyayaFlow is a three-tier monorepo:

```
Browser ──► Next.js 15 (web) ──► Express API (server) ──► PostgreSQL (Prisma)
                                   │
                                   └── deterministic mock runtime (USE_MOCK=true)
```

During evaluation the entire product runs against the mock runtime; swapping to the real API is a single environment flag on each side.

## Workspaces

### web (`/web`)

- **Next.js 15 App Router**, React 19, TypeScript strict.
- **Data fetching**: TanStack React Query. `src/lib/api/client.ts` is the single API surface; every call is either a mock producer (deterministic, seeded) or a real `fetch`.
- **State**: `AuthProvider` (localStorage session), theme via `next-themes`.
- **Styling**: Tailwind with a custom design system — 8px spacing, 16px radii, glassmorphism, gradient brand (royal → electric). Framer Motion for animation.
- **Routing guard**: all authenticated routes live under `(app)` and are gated by `AppShell`; the landing page redirects signed-in users to `/dashboard`.

### server (`/server`)

- **Express 4 + TypeScript (NodeNext/ESM)**.
- **Auth**: JWT (HS256, issuer/audience pinned) with role claims; `requireAuth` + `requireRoles` middleware.
- **Input validation**: Zod.
- **Data layer**: `src/data/seed.ts` — a fully typed, deterministic generator mirroring the web mock (same seed function and shapes) so the two sides stay in sync.
- **Prisma schema** (`prisma/schema.prisma`) is the canonical persistence model (User, Court, Judge, Courtroom, Case, Hearing, Order, Translation, Notification, Activity, AuditEntry).
- **Ops**: helmet, CORS allow-list, rate limiting (auth: 20/15min, api: 240/min), graceful shutdown.

## Security

- MFA flags on every user; OTP flow is real: cryptographically random 6-digit codes are stored only as HMAC-SHA256 digests, expire after 5 minutes, are single-use, invalidated on resend, and lock after 5 wrong attempts. The code is delivered to the account's **registered** email/phone only and is never returned to the browser. In development — when no delivery provider is configured — the code is printed to the API console and read back by the verify page through a dev-only `GET /api/auth/dev-otp/:id` endpoint (a hard 404 in production).
- Auth endpoints: `POST /api/auth/login|signup|resend-otp|verify-otp|refresh|logout`, `GET /api/auth/me`, `GET /api/auth/dev-otp/:id` (development only). Refresh tokens are rotated (single-use) and stored as SHA-256 hashes.
- RBAC enforced server-side — e.g. `/api/admin/*` returns 403 for non-admin roles (verified in CI smoke test).
- Security headers set at both the Next config and NGINX layers (HSTS, X-Frame-Options, nosniff, Referrer-Policy).
- Audit trail is append-only with a hash-chain integrity indicator.
- Secrets never committed; `.env.example` committed, real env files ignored.

## Determinism

All demo data derives from a string-seeded PRNG (`seeded(seed)`). Identical input → identical data across rebuilds and across web/server, which keeps screenshots, tests and demos reproducible. Dates use UTC generation to avoid timezone drift.

## Deployment topology

- `infra/docker/web.Dockerfile` — multi-stage Next build, `node:22-alpine` runtime.
- `infra/docker/api.Dockerfile` — multi-stage `tsc` build, ESM runtime.
- `docker-compose.yml` — web + api with healthcheck dependency ordering.
- `infra/nginx/nginx.conf` — reverse proxy, gzip, caching, security headers.
- `.github/workflows/ci.yml` — typecheck + build + API smoke test per workspace, then Docker build.

## CI smoke test

Starts the compiled API, asserts:

1. `GET /health` → 200
2. `GET /api/dashboard/metrics` → seeded metrics
3. `POST /api/auth/login` with a seeded super-admin → JWT issued
