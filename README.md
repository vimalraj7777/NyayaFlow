# NyayaFlow

AI-powered judicial scheduling and citizen communication for the Indian judiciary.

A production-grade web platform that modernises court operations — smart cause-list scheduling with conflict detection, AI order summarisation translated into 12 Indian languages, role-based portals for judges, advocates, staff and citizens, and full institutional analytics.

## Repo layout

```
NyayaFlow/
├── web/          Next.js 15 app (App Router, React 19, Tailwind, Framer Motion, Recharts, React Query)
├── server/       Express API (TypeScript, Prisma schema, JWT auth, deterministic mock runtime)
├── infra/        Docker images, NGINX reverse proxy
├── .github/      GitHub Actions CI
└── docker-compose.yml
```

## Quick start

Prerequisites: Node.js ≥ 20 (built against Node 26 / npm 12), npm ≥ 10.

### 1. Web app (mock mode — zero backend needed)

```bash
cd web
npm install
npm run dev          # http://localhost:3000
```

The app ships with a built-in deterministic mock API (`NEXT_PUBLIC_USE_MOCK_API=true`), so the whole product is demoable without running the server.

### 2. API server

```bash
cd server
cp .env.example .env
npm install
npm run dev          # http://localhost:4000
```

Point the web app at it by setting `NEXT_PUBLIC_USE_MOCK_API=false` in `web/.env.local`.

### 3. Everything at once

```bash
npm install          # root dev deps (concurrently)
npm run dev          # starts web :3000 + api :4000
```

### Demo accounts

Any seeded email works with any password (mock verifier). Examples:

| Role        | Email                        |
|-------------|------------------------------|
| Justice     | a.sharma@hc-delhi.nic.in     |
| Justice     | v.rathore@hc-delhi.nic.in    |
| Advocate    | karan@mehtaassociates.in     |
| Staff       | ramesh.kulkarni@nic.in       |
| Citizen     | rajendra.prasad@gmail.com    |
| Super admin | aisha@nyayaflow.nic.in       |

## Modules

- **Dashboard** — live operations overview: pendency, hearings, disposal, workload, court utilisation.
- **Cause List** — today's list with filters, courtroom tabs and status badges.
- **Smart Scheduler** — drag-and-drop board by courtroom/bench, AI suggestions, conflict rail, undo/apply with decision transparency.
- **Order Summaries** — AI-extracted findings, directions and deadlines; 12-language translation centre; PDF/SMS/WhatsApp/voice delivery previews.
- **Portals** — Litigant (`/litigant`), Advocate (`/advocate`), Bench (`/judge`) — role-scoped views.
- **Analytics** — disposal trends, pendency by risk, bench productivity, courtroom utilisation.
- **Admin Console** — platform health, users & RBAC matrix, immutable audit trail, scheduled reports.
- **Semantic Search** — plain-language search across cases, orders and cause lists.

## Scripts

| Command                | Workspace | Purpose                             |
|------------------------|-----------|-------------------------------------|
| `npm run dev`          | root      | Run web + api concurrently          |
| `npm run build`        | root      | Production-build both apps          |
| `npm run typecheck`    | root      | `tsc --noEmit` in web and server    |
| `npm run start`        | server    | Serve compiled API                  |
| `npm run prisma:migrate` | server  | Migrate the real PostgreSQL schema  |

## Testing modes

- **Mock API** (`USE_MOCK=true`): deterministic seeded data — no DB, no network, stable across rebuilds.
- **Real API**: `npm run prisma:push`, start the server, flip `NEXT_PUBLIC_USE_MOCK_API=false`. Auth is JWT-based; RBAC enforced server-side (`/api/admin/*` requires `SUPER_ADMIN`/`ADMIN`).

## Deployment

```bash
docker compose up --build -d
```

`web` on :3000, `api` on :4000, both fronted by `infra/nginx/nginx.conf`. CI in `.github/workflows/ci.yml` runs typecheck + build + API smoke test on every push.

## License

Proprietary — © 2026 NyayaFlow. Internal evaluation build.
