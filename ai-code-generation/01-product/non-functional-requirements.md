# Non-Functional Requirements

Every item distinguishes **Verified** current behavior/configuration from **Proposed** engineering targets.

---

## 1. Scalability & Concurrency [Verified]

- **Multi-Process Clustering:** [server/cluster.js](file:///home/arivu/groupManagementPortal/server/cluster.js) forks `WEB_CONCURRENCY` (or `WORKERS`, defaulting to `min(8, os.cpus().length || 4)`) worker processes with automatic respawn on worker exit.
- **Cron & Scheduler Isolation:** [server/server.js](file:///home/arivu/groupManagementPortal/server/server.js) restricts `startPhaseEndScheduler()`, `startPhaseFinalizationCron()`, and startup warmups to Cluster Worker 1 (`!cluster.isWorker || cluster.worker?.id === 1`).
- **libuv Threadpool Scaling:** `server.js` scales `UV_THREADPOOL_SIZE` to `min(128, max(4, cpuCount * 2))` to avoid starving `bcrypt` hashing and crypto operations under concurrent logins/seeding.
- **Horizontal Realtime Scaling:** [server/realtime/socket.js](file:///home/arivu/groupManagementPortal/server/realtime/socket.js) attaches `@socket.io/redis-adapter` when `REDIS_URL` is configured, allowing Socket.IO room broadcasts across all cluster workers/nodes.
- **MySQL Connection Pool Budgeting:** [server/config/db.js](file:///home/arivu/groupManagementPortal/server/config/db.js) configures per-worker pooling (`DB_CONNECTION_LIMIT`, `DB_MAX_IDLE`, `DB_IDLE_TIMEOUT_MS`, `DB_QUEUE_LIMIT`, TCP keepalive). Note: total potential DB connections = `WEB_CONCURRENCY * DB_CONNECTION_LIMIT` (e.g., `4 * 12 = 48` in [docker-compose.yml](file:///home/arivu/groupManagementPortal/docker-compose.yml)).

---

## 2. Performance [Verified + Proposed]

### Verified Current Mechanisms
- **Response Compression:** `compression()` middleware enabled globally in [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js) and `gzip` enabled in [client/nginx.conf](file:///home/arivu/groupManagementPortal/client/nginx.conf).
- **Server-Side Read-Through Caching:** [server/utils/cacheService.js](file:///home/arivu/groupManagementPortal/server/utils/cacheService.js) caches hot read paths in Redis (with automatic in-memory fallback):
  - `groups:catalogue`: 8s TTL (`group.service.js`)
  - `phases:current`: 30s TTL (`phase.service.js`)
  - `leaderboard:*`: 15s TTL (`eligibility.service.js`)
- **Client-Side Caching & Chunk Splitting:**
  - [client/src/lib/api.ts](file:///home/arivu/groupManagementPortal/client/src/lib/api.ts) caches GET calls in memory or `localStorage` (`SHORT: 30s`, `MEDIUM: 2m`, `LONG: 10m`) with tag invalidation.
  - [client/src/store/api/sharedApi.js](file:///home/arivu/groupManagementPortal/client/src/store/api/sharedApi.js) keeps unused RTK Query entries for `120s`.
  - [client/vite.config.js](file:///home/arivu/groupManagementPortal/client/vite.config.js) splits vendor bundles (`router`, `state`, `mui`, `network`, `vendor`), and all admin/student pages use `React.lazy`.
- **Recorded Benchmark Baseline (from [docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md](file:///home/arivu/groupManagementPortal/docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md)):**
  - In-process `quickBench.js` against 8-worker local cluster: `1,234.4 RPS`, `70.22 ms` p50, `169.81 ms` p95, `0.00%` error rate *(recorded in existing doc; not independently re-executed in this audit)*.
- **Load Test Thresholds Defined ([server/scripts/load-test.js](file:///home/arivu/groupManagementPortal/server/scripts/load-test.js)):**
  - `http_req_duration`: `p(95) < 300ms`, `p(99) < 800ms`
  - `http_req_failed`: `< 1%`

### Proposed Performance Targets `[NEEDS DEVELOPER DECISION]`
- `[Proposed]` Enforce server-side pagination (`limit <= 100`) on all large list endpoints (currently `getGroups`, `getAllMemberships`, `getEventsWithOdDetails` return full collections).
- `[Proposed]` Eliminate remaining N+1 queries (e.g., `onDuty.service.js:getEventsWithOdDetails`, `team.service.js:searchEventRegistrationCandidates`).

---

## 3. Security [Verified]

- **Authentication:** HTTP-only cookie (`token`) signed with HS256 JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`), `sameSite` (`lax`/`strict`/`none`), and configurable `COOKIE_SECURE` ([server/config/runtime.js](file:///home/arivu/groupManagementPortal/server/config/runtime.js)).
- **Password Storage:** `bcrypt` with 10 salt rounds (`register.controller.js`, `bootstrapAdmin.js`), constant-time `DUMMY_HASH` comparison on missing user (`auth.controller.js`).
- **CORS:** Explicit allowlist from `CORS_ALLOWED_ORIGINS` and `FRONTEND_ORIGIN` with `credentials: true` (`server/config/runtime.js`).
- **Rate Limiting:** 4-tier Redis/memory fixed-window limiter (`rateLimit.middleware.js`) + Nginx edge limits (`60r/s` `/api/`, `20r/s` `/socket.io/` in `client/nginx.conf`).
- **AI Prompt Injection Mitigation:** System prompt in `support.service.js` wraps user queries defensively and uses structured JSON schema output (`TRIAGE_RESPONSE_SCHEMA`).
- **Known Security Gaps:** See [security-guidelines.md](../06-engineering-standards/security-guidelines.md) (e.g., unauthenticated `/uploads` static directory, missing CSRF tokens if `SameSite=None`, lack of magic-byte file verification on OD proof uploads, and broad `CAPTAIN`/`STUDENT` access on several `GET` endpoints).

---

## 4. Reliability & Availability [Verified]

- **Graceful Degradation:**
  - Redis unavailable -> `cacheService.js` and `rateLimit.middleware.js` automatically fall back to in-memory `Map` stores (rate limiter fails open on Redis runtime errors); Socket.IO falls back to in-memory adapter.
  - `GEMINI_API_KEY` missing or Gemini API error/timeout (10s) -> `support.service.js` seamlessly switches to deterministic DB-backed response engine (`DATABASE_DIRECT` / `DATABASE_FALLBACK`).
- **Job Recovery:** `phaseEndScheduler.js` recovers stale `RUNNING` jobs locked for `> 5 minutes`, retries failed phase completions with linear backoff (`60s * attempts`, capped at `5 minutes`), and `phaseFinalization.cron.js` runs a catch-up sweep on startup.
- **Process Resilience:** `cluster.js` respawns crashed workers; `server.js` logs `unhandledRejection` and `uncaughtException`. *(Note: logging and exiting on `uncaughtException` is `[Proposed]` to avoid corrupted worker state.)*

---

## 5. Maintainability & Observability [Verified]

- **Modular Backend Architecture:** Feature modules under `server/modules/<domain>/` split routes, validation, controllers, services, repositories, and `.schema.sql` definitions.
- **Audit Trail:** Administrative and high-impact domain mutations record structured records in `audit_logs` via `auditService.logActionSafe`.
- **Observability Gaps:**
  - `systemMetrics.service.js` returns `null` for `api_usage_per_hour`, `error_rate`, and `failed_operations`.
  - No structured JSON logger (uses `console.log` / `console.error` / `console.warn`).
  - No `/health` or `/ready` endpoint (`server/app.js` returns `404` on `/health`).
