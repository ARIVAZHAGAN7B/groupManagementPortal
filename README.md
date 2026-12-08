# GM Portal — Group Lifecycle & Evaluation Platform

GM Portal (Group Management Portal) is a full-stack web application for managing student groups, memberships, operational phases, eligibility evaluation, events, technical hubs, on-duty approvals, and real-time notifications from a unified platform.

The repository is split into three top-level directories plus containerization and CI configuration:

- `client/`: Vite + React 19 frontend (TypeScript & JavaScript) served via Nginx in Docker
- `server/`: Clustered Node.js + Express 5 API, Socket.IO real-time server, scheduled phase workers, Gemini AI support service, Jest/Supertest API tests, and MySQL 8 schema/migrations
- `docs/`: Architecture, performance benchmarking, feature guides, and deployment documentation
- `.github/workflows/ci.yml`: GitHub Actions CI pipeline running backend Jest/Supertest API test suites and frontend production build checks on PRs and pushes to `main`

> **Architecture & Scaling Deep Dive:** For a detailed breakdown of the multi-worker cluster design, Redis/in-memory caching, connection pool budgeting, SQL query plan optimization, and empirical benchmark results, see [docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md](docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md).

## Key Engineering Highlights

- **Clustered Node.js Backend (`server/cluster.js`):** Scales across CPU cores (`WEB_CONCURRENCY` / `os.cpus().length`, capped at 8 by default) with automatic worker respawning and Worker-1 isolation for scheduled cron jobs.
- **MySQL 8 + Composite B-Tree Indexing:** Budgeted `mysql2` connection pooling, Knex schema migrations, and composite B-Tree indexes (`server/scripts/applyPerformanceIndexes.js`), alongside `EXPLAIN`-verified query-plan optimization on group overview queries.
- **Redis Read-Through Caching (`server/utils/cacheService.js`):** Atomic `getOrSet` caching with prefix-based invalidation (`delPrefix`) for hot read paths (groups catalogue, current phase, leaderboards) and automatic in-memory TTL fallback when `REDIS_URL` is not configured.
- **Authenticated Real-Time Rooms (`server/realtime/socket.js`):** Socket.IO authenticated via HTTP-only JWT cookies with scoped rooms (`authenticated`, `admins`, `user:*`, `role:*`, `student:*`, `group:*`, `team:*`) and `@socket.io/redis-adapter` horizontal pub/sub scaling.
- **Automated Phase Lifecycle Workers (`server/jobs/`):** Event-driven `phaseEndScheduler.js` (with retry backoff) and `phaseFinalization.cron.js` (`node-cron`) for automated phase finalization and startup catch-up sweeps.
- **AI Support & Query Triage (`server/modules/support/`):** Integrates the Google Gemini API (`@google/genai`) grounded in live relational student/admin context, with automatic fallback to a deterministic database-backed response engine when `GEMINI_API_KEY` is absent or unavailable.
- **Load Testing & Benchmarking (`server/scripts/`):** Includes a `k6` ramping-arrival-rate load test (`server/scripts/load-test.js`), an in-process async benchmark (`server/scripts/quickBench.js`, documented at 1,234.4 RPS / 70.22 ms p50 / 169.81 ms p95 / 0.00% errors on an 8-worker local cluster), and a MySQL buffer-pool tuning audit (`server/scripts/checkMySqlTuning.js`).
- **Docker, Nginx & GitHub Actions CI:** Containerized with `docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, and `client/nginx.conf` (SPA routing + `/api/` and `/socket.io/` reverse proxy), with automated Jest/Supertest API testing and Vite build checks in `.github/workflows/ci.yml`.

## What The Project Covers

The platform supports two primary user experiences:

- `STUDENT`: personal dashboard, group details, group/event-group join requests, teams and technical hubs, event participation, on-duty (OD) requests, leaderboard, eligibility history, and AI support assistant
- `ADMIN` / `SYSTEM_ADMIN`: group lifecycle management, membership and student management, event and team/hub operations, OD approval workflows, phase configuration and history, eligibility and base-point controls, holidays/change-day/incubation settings, leadership and tier-change request workflows, audit logs, system metrics, and AI support

Core domain capabilities implemented in the codebase:

- Cookie-based authentication with JWT-backed sessions and role-based access control (`ADMIN`, `SYSTEM_ADMIN`, `STUDENT`)
- Group, membership, section, and join-request lifecycle management
- Teams, technical hubs, event groups, and event team invitations
- Event lifecycle management and On-Duty (OD) approval workflows
- Phase scheduling, automated phase finalization, and target tracking
- Individual & group eligibility evaluation, base points, and multiplier scoring
- Activity points write workflows, group points ledger, and leaderboards
- Leadership-role and group/team tier-change request workflows
- Audit logging and system metrics telemetry
- Real-time dashboard and queue synchronization via Socket.IO
- Context-aware AI query triage via Google Gemini API

## Tech Stack

### Frontend (`client/`)

- React 19
- TypeScript & JavaScript (ES6+)
- Redux Toolkit & React Redux
- React Router 7
- Axios
- Socket.IO client
- Material UI (`@mui/material`)
- Tailwind CSS 4
- Vite 7

### Backend & Data (`server/`)

- Node.js (`cluster` + single-process entrypoints)
- Express 5
- MySQL 8 (`mysql2` + Knex migrations)
- Redis (`redis` + `@socket.io/redis-adapter`) with in-memory TTL fallback
- Socket.IO
- Google Gemini API (`@google/genai`)
- JWT + HTTP-only cookie auth & `bcrypt`
- Joi validation, `compression`, `node-cron`

### Testing, CI & Infrastructure

- Jest & Supertest (`server/__tests__/`)
- `k6` load testing (`server/scripts/load-test.js`) & async load benchmark (`server/scripts/quickBench.js`)
- Docker & Docker Compose (`docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`)
- Nginx reverse proxy & static SPA server (`client/nginx.conf`)
- GitHub Actions CI (`.github/workflows/ci.yml`)
- ESLint & Vite production build (`client/`)

## Repository Layout

```text
groupManagementPortal/
|-- .github/
|   `-- workflows/
|       `-- ci.yml                # PR & main CI: Jest/Supertest API tests + client lint/build
|-- client/
|   |-- public/
|   |-- src/
|   |   |-- admin/                # Admin routes, pages (.jsx/.tsx), and components
|   |   |-- students/             # Student routes, pages, and components
|   |   |-- shared/               # Shared pages (e.g. SupportPage), UI, theme, route helpers
|   |   |-- service/              # Axios API wrappers by domain
|   |   |-- store/                # Redux Toolkit store and slices
|   |   |-- hooks/                # Reusable frontend hooks
|   |   |-- lib/                  # Axios client (api.ts), cache, realtime client
|   |   `-- utils/
|   |-- Dockerfile                # Multi-stage Vite build -> Nginx runtime
|   |-- nginx.conf                # SPA fallback + /api and /socket.io reverse proxy
|   |-- .env.example
|   `-- package.json
|-- server/
|   |-- __tests__/                # Jest & Supertest API and cache unit/integration tests
|   |-- config/                   # Env loading, runtime CORS/cookie config, DB pool
|   |-- controllers/              # Auth and registration controllers
|   |-- jobs/                     # Phase-end scheduler and cron finalization
|   |-- middlewares/              # Auth and role middleware
|   |-- migrations/              # Knex schema & performance index migrations
|   |-- modules/                  # Domain modules (group, phase, eligibility, support, onDuty, etc.)
|   |-- realtime/                 # Socket.IO server, room sync, and Redis adapter hook
|   |-- routes/                   # Auth and registration routes
|   |-- scripts/                  # Schema, indexes, seeds, tuning audit, and k6/load scripts
|   |-- sql/                      # Core SQL schema definitions
|   |-- utils/                    # cacheService (Redis + memory), JWT, pagination, departments
|   |-- Dockerfile                # Node 20 Alpine clustered server image
|   |-- cluster.js                # Multi-worker cluster primary/worker entrypoint
|   |-- server.js                 # HTTP server, migrations, Worker-1 crons, Socket.IO init
|   |-- app.js                    # Express app, compression, routes, error handling
|   |-- .env.example
|   `-- package.json
|-- docs/                         # Architecture, scaling, OD guides, and deployment docs
|-- docker-compose.yml            # MySQL 8, Redis 7, clustered Node server, and Nginx client
`-- README.md
```

## Architecture Overview

1. The Vite + React 19 frontend sends requests to the Express 5 API with `withCredentials: true` (directly via `VITE_API_BASE_URL` or through Nginx `/api/` and `/socket.io/` reverse proxy routes).
2. The backend authenticates requests via the HTTP-only `token` JWT cookie (`server/middlewares/auth.middleware.js`) and enforces role permissions (`server/middlewares/role.middleware.js`).
3. Domain logic is modularized under `server/modules/*`.
4. Hot read endpoints (`groups`, `phases`, `eligibility`) use `cacheService.getOrSet` (Redis when `REDIS_URL` is configured, with automatic in-memory TTL fallback) and invalidate prefixes on mutations.
5. Relational data is stored in MySQL 8, managed via SQL schema files / Knex migrations and composite B-Tree indexes.
6. Socket.IO authenticates connections from the `token` cookie, places sockets into scoped rooms, and supports multi-worker fan-out via `@socket.io/redis-adapter`.
7. Worker 1 runs `phaseEndScheduler` and `phaseFinalization.cron` on startup while all cluster workers serve HTTP and WebSocket traffic.

## Main Functional Areas

### Frontend Areas

- Admin routes: `client/src/admin/adminRoutes.jsx`
- Student routes: `client/src/students/studentRoutes.jsx`

Admin screens include:

- dashboard & audit logs
- groups (list, create, edit, details), membership management, student management & detail view
- event management & event details, event join requests
- team, hub, and event-group management (including memberships and team targets)
- on-duty (OD) event and request management
- phase configuration and phase history
- eligibility and base-points management
- change-day, holiday, and incubation configuration
- leadership-request and tier-change-request management
- settings and AI support page

Student screens include:

- dashboard, my group, all groups, group details
- teams, hubs, events, event groups, and detail views
- my teams / my hubs / my event groups & team requests
- on-duty (OD) portal
- leaderboard & eligibility history
- AI support page

### Backend API Modules

Mounted in `server/app.js`:

| Route Prefix | Purpose |
| --- | --- |
| `/api/auth` | login, logout, session inspection |
| `/api/register` | create students, admins, or seed students |
| `/api/groups` | group CRUD, status, and tier operations |
| `/api/membership` | group membership and rank management |
| `/api/join-requests` | group join request workflow |
| `/api/phases` | phase creation, targets, scheduling, and history |
| `/api/eligibility` | eligibility status, base points, overrides, leaderboards, and history |
| `/api/events` | event CRUD and lifecycle actions |
| `/api/teams` | teams, memberships, and team operations |
| `/api/sections` | section lookup and management |
| `/api/hubs` | technical hub operations and memberships |
| `/api/event-groups` | alias of team routes for event-group UX |
| `/api/event-join-requests` | event-group join requests |
| `/api/event-group-join-requests` | alias of event join request routes |
| `/api/event-team-invitations` | event team invitation workflows |
| `/api/on-duty` | on-duty (OD) events and multi-tier approval requests |
| `/api/audit-logs` | audit log listing |
| `/api/system-config` | policy, incubation, holidays |
| `/api/leadership-requests` | leadership role request workflow |
| `/api/group-tier-requests` | group tier change requests |
| `/api/group-tier-change` | group tier change operations |
| `/api/team-change-tier` | team tier preview and apply endpoints |
| `/api/team-targets` | team target configuration |
| `/api/group-points` | group point ledger and totals |
| `/api/activity-points-write` | activity points allocation and updates |
| `/api/system-metrics` | system health and telemetry metrics |
| `/api/support` | AI support chat (`POST /chat`) and role-based suggestions (`GET /suggestions`) |
| `/api/profile` | authenticated profile lookup |

## Docker & Nginx Deployment

Run the full containerized stack (MySQL 8, Redis 7, clustered Node.js API, and Nginx-served React 19 client):

```powershell
docker compose up --build -d
```

- Frontend (Nginx): `http://localhost` (proxies `/api/*`, `/socket.io/*`, and `/uploads/*` to `server:5000`)
- Backend API: `http://localhost:5000`
- For cloud VM / AWS EC2 or Render deployments, see also [docs/RENDER-DEPLOYMENT-GUIDE.md](docs/RENDER-DEPLOYMENT-GUIDE.md) and configure `JWT_SECRET`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_ORIGIN`, `COOKIE_SECURE`, and `GEMINI_API_KEY`.

## Local Development Setup

### Prerequisites

- Node.js LTS (20+)
- npm
- MySQL 8+ (with a target database created)
- Redis (optional locally; falls back to in-memory TTL cache when `REDIS_URL` is omitted)
- Google Gemini API key (optional; `GEMINI_API_KEY`, falls back to deterministic DB responses when omitted)

This repository does not have a root `package.json`; install and run `server/` and `client/` separately.

### 1. Install Dependencies

```powershell
cd server
npm install

cd ..\client
npm install
```

### 2. Configure Environment Files

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Example local HTTP configuration for `server/.env`:

```dotenv
NODE_ENV=development
PORT=5000

JWT_SECRET=replace-with-a-strong-secret
JWT_EXPIRES_IN=1d

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-password
DB_NAME=group_management_portal
DB_WAIT_FOR_CONNECTIONS=true
DB_CONNECTION_LIMIT=12
DB_MAX_IDLE=12
DB_IDLE_TIMEOUT_MS=60000
DB_QUEUE_LIMIT=100
DB_ENABLE_KEEPALIVE=true
DB_KEEPALIVE_INITIAL_DELAY_MS=0
DB_SSL=false

CORS_ALLOWED_ORIGINS=http://localhost:5173
FRONTEND_ORIGIN=http://localhost:5173
COOKIE_SAME_SITE=lax
COOKIE_SECURE=false
COOKIE_DOMAIN=

PHASE_FINALIZER_CRON_ENABLED=true
PHASE_FINALIZER_CRON=*/15 * * * * *
HOLIDAY_CACHE_TTL_MS=300000

# Optional integrations
# REDIS_URL=redis://127.0.0.1:6379
# GEMINI_API_KEY=your-gemini-api-key
# WEB_CONCURRENCY=4
```

Example `client/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

Notes:

- `server/config/env.js` validates required backend environment variables on startup.
- `client/src/lib/api.ts` falls back to `window.location.origin` if `VITE_API_BASE_URL` is unset (used by the Nginx reverse-proxy container setup). Set it explicitly to `http://localhost:5000` during local Vite dev.
- For local HTTP development, set `COOKIE_SECURE=false` and `COOKIE_SAME_SITE=lax`.

### 3. Initialize Database Schema & Indexes

```powershell
cd server
npm run migrate
# Or apply raw SQL schema + performance indexes directly:
# npm run schema:apply
# npm run indexes:apply
```

### 4. Bootstrap Initial Admin (and Optional Seed Data)

```powershell
cd server
$env:BOOTSTRAP_ADMIN_ID="ADM001"
$env:BOOTSTRAP_ADMIN_NAME="System Admin"
$env:BOOTSTRAP_ADMIN_EMAIL="admin@example.com"
$env:BOOTSTRAP_ADMIN_PASSWORD="ChangeMe123!"
$env:BOOTSTRAP_ADMIN_ROLE="SYSTEM_ADMIN"
npm run admin:bootstrap
```

Accepted bootstrap roles: `ADMIN`, `SYSTEM_ADMIN`.

### 5. Start The Backend

Single-process development mode (with `nodemon`):

```powershell
cd server
npm run dev
```

Production / clustered mode (`server/cluster.js`):

```powershell
cd server
npm run start:cluster
```

On startup, `server/server.js` runs pending Knex migrations, verifies the MySQL connection, starts `phaseEndScheduler` and `phaseFinalization.cron` on Worker 1, warms up rank review and eligibility point syncs, and attaches Socket.IO to the HTTP server.

### 6. Start The Frontend

```powershell
cd client
npm run dev
```

Open `http://localhost:5173`.

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | runtime environment (`development`, `production`) |
| `PORT` | Yes | API server port |
| `JWT_SECRET` | Yes | secret used to sign JWT auth cookies |
| `JWT_EXPIRES_IN` | Yes | session duration string (e.g. `1d`) |
| `DB_HOST` | Yes | MySQL host |
| `DB_PORT` | Yes | MySQL port |
| `DB_USER` | Yes | MySQL username |
| `DB_PASSWORD` | Yes | MySQL password |
| `DB_NAME` | Yes | MySQL database name |
| `DB_SSL` | Optional | enables SSL for managed cloud MySQL (`true`/`false`) |
| `DB_WAIT_FOR_CONNECTIONS` | Yes | pool wait mode (`true`/`false`) |
| `DB_CONNECTION_LIMIT` | Yes | max MySQL connections per worker |
| `DB_MAX_IDLE` | Yes | max idle connections |
| `DB_IDLE_TIMEOUT_MS` | Yes | idle timeout for pooled connections |
| `DB_QUEUE_LIMIT` | Yes | queued request backpressure limit (`0` = unlimited) |
| `DB_ENABLE_KEEPALIVE` | Yes | enables TCP keepalive |
| `DB_KEEPALIVE_INITIAL_DELAY_MS` | Yes | keepalive start delay |
| `CORS_ALLOWED_ORIGINS` | Recommended | comma-separated allowed origins |
| `FRONTEND_ORIGIN` | Recommended | frontend origin list merged into CORS allowlist |
| `COOKIE_SAME_SITE` | Yes | `lax`, `strict`, or `none` |
| `COOKIE_SECURE` | Yes | `true` for HTTPS-only cookies |
| `COOKIE_DOMAIN` | Optional | cookie domain override |
| `PHASE_FINALIZER_CRON_ENABLED` | Yes | enables or disables cron sweep |
| `PHASE_FINALIZER_CRON` | Yes | cron expression for phase finalization |
| `HOLIDAY_CACHE_TTL_MS` | Yes | holiday cache TTL in milliseconds |
| `REDIS_URL` | Optional | enables Redis read-through cache and Socket.IO Redis adapter |
| `GEMINI_API_KEY` | Optional | enables Google Gemini AI responses on `/api/support/chat` |
| `WEB_CONCURRENCY` / `WORKERS` | Optional | overrides worker count in `server/cluster.js` |

### Client (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Strongly recommended | absolute base URL for the Express API (leave empty when proxied behind Nginx) |
| `VITE_BACKEND_API` | Optional fallback | legacy fallback name also supported by the client |

## Available Scripts

### Server (`server/package.json`)

| Command | Description |
| --- | --- |
| `npm start` | starts the single-process server (`node server.js`) |
| `npm run dev` | starts the API with `nodemon` |
| `npm run start:cluster` | forks multi-core cluster workers via `node cluster.js` |
| `npm test` | runs the Jest & Supertest API test suite |
| `npm run migrate` | runs latest Knex database migrations |
| `npm run migrate:status` | checks Knex migration status |
| `npm run schema:apply` | applies raw SQL schema files via `scripts/applySchema.js` |
| `npm run schema:reset` | resets the database via `scripts/resetDatabase.js` |
| `npm run indexes:apply` | applies missing composite performance indexes |
| `npm run admin:bootstrap` | creates the initial `ADMIN` / `SYSTEM_ADMIN` account |
| `npm run seed` | seeds sample data (`scripts/seedAll.js`) |
| `npm run seed:clean` | cleans and re-seeds sample data |
| `npm run seed:verify` | verifies seeded data integrity |
| `npm run seed:counts` | prints row counts across tables |

### Client (`client/package.json`)

| Command | Description |
| --- | --- |
| `npm run dev` | starts the Vite development server |
| `npm run build` | creates a production build |
| `npm run preview` | previews the production build locally |
| `npm run lint` | runs ESLint |

## Testing, CI & Load Benchmarks

- **API & Cache Test Suite (Jest + Supertest):**
  ```powershell
  cd server
  npm test
  ```
- **Frontend Lint & Build:**
  ```powershell
  cd client
  npm run lint
  npm run build
  ```
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Automatically runs `server` Jest/Supertest API test suites and `client` production build verification on every pull request and push to `main`.
- **k6 Load Test (`server/scripts/load-test.js`):** Ramping-arrival-rate k6 scenario targeting `/api/eligibility/my-dashboard-summary`, `/api/groups/`, `/api/auth/me`, and `/api/eligibility/leaderboards` with `p(95)<300ms`, `p(99)<800ms`, and `<1%` error-rate thresholds.
  ```powershell
  k6 run -e BASE_URL=http://localhost:5000 -e AUTH_TOKEN=<jwt> server/scripts/load-test.js
  ```
- **In-Process Benchmark (`server/scripts/quickBench.js`) & MySQL Audit (`server/scripts/checkMySqlTuning.js`):** Benchmarks hot cached endpoints and audits InnoDB buffer pool hit ratios (results documented in [docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md](docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md)).
