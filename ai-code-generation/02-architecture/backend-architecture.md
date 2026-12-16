# Backend Architecture

> **Source of Truth:** `server/cluster.js`, `server/server.js`, `server/app.js`, `server/modules/*`

---

## 1. Layered Request Lifecycle [Verified]

Every HTTP request follows a consistent Express 5 pipeline:

```mermaid
flowchart LR
    Req["HTTP Request"] --> Proxy["trust proxy + compression()"]
    Proxy --> Body["express.json({ limit: '10mb' })<br/>+ cookieParser() + cors()"]
    Body --> GlobalRL["rateLimiters.globalApi (300/min)"]
    GlobalRL --> Route["Module Router (*.routes.js)"]
    Route --> Auth["authenticate (JWT cookie)"]
    Auth --> RBAC["authorize(...roles)"]
    RBAC --> TierRL["Route Rate Limiter (Tier 1-3)"]
    TierRL --> Val["Validation Middleware (*.validation.js)"]
    Val --> Ctrl["Controller (*.controller.js)"]
    Ctrl --> Svc["Service (*.service.js)"]
    Svc --> Repo["Repository (*.repository.js)"]
    Repo --> DB[("MySQL 8 Pool")]
    Svc --> Cache["cacheService (Redis / Memory)"]
    Ctrl --> Audit["auditService.logActionSafe"]
    Ctrl --> RT["realtime/events.js (Socket.IO)"]
```

---

## 2. Module Internal Pattern [Verified]

Each domain under `server/modules/<domain>/` follows a 4-tier split (with minor variations):

| Layer | Responsibility | Examples & Exceptions |
| --- | --- | --- |
| `*.routes.js` | Express router, `authenticate`, `authorize(...)`, `rateLimiters.*`, validation middleware wiring. | `phase`, `eligibility`, `groupPoint`, etc. |
| `*.validation.js` | Joi schema or custom request validator middleware (`400` on invalid payload). | Present on 8 modules (`eligibility`, `eventJoinRequest`, `group` [empty], `groupPoint`, `groupTierRequest`, `joinRequest`, `leadershipRequest`, `membership`, `teamTarget`). Remaining modules validate in service. |
| `*.controller.js` | HTTP request/response mapping, status codes, `auditService.logActionSafe`, `realtime/events.js` broadcasts. | `groupTierChange.controller.js` delegates directly to `teamChangeTier.service.js`. |
| `*.service.js` | Business rules, policy checks, transaction boundaries (`db.getConnection()`), `cacheService` read/invalidate, cross-module orchestration. | Helper services exist in `groupSwitch.service.js`, `phase.finalization.js`, `targetComputation.service.js`, `eventHubEligibility.service.js`, `eventParticipation.service.js`, `support.triage.js`. |
| `*.repository.js` | Parameterized `mysql2/promise` SQL queries (`db.query` or `conn.query`), row locking (`FOR UPDATE`). | `section` reuses `team.repository.js`; `groupTierChange` reuses `teamChangeTier.repository.js`. |
| `*.schema.sql` | Table DDL (`CREATE TABLE IF NOT EXISTS`) + indexes/FKs. | Absent for `section`, `groupTierChange`, `systemMetrics`. |

---

## 3. Cross-Cutting Services & Background Processing [Verified]

- **Database Pool ([config/db.js](file:///home/arivu/groupManagementPortal/server/config/db.js)):** `mysql2/promise` pool with `getPoolMetrics()`. Repositories accept an optional `executor = db` parameter so services can pass a transaction `conn` (`const conn = await db.getConnection(); await conn.beginTransaction();`).
- **Central Error Handling ([server/app.js](file:///home/arivu/groupManagementPortal/server/app.js)):** 404 catch-all + global `(err, req, res, next)` handler. **Note:** Most controllers wrap handlers in `try/catch` and return `{ message }` or `{ error }` directly (`400`/`500`), bypassing the global error handler.
- **Background Jobs (`server/jobs/`):**
  - [phaseEndScheduler.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseEndScheduler.js): Event-driven timer reading `phase_end_jobs` table (`PENDING` -> `RUNNING` with `locked_by` -> `COMPLETED`), stale-lock recovery (`> 5m`), retry backoff (`60s * attempts`, max `5m`).
  - [phaseFinalization.cron.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseFinalization.cron.js): Periodic safety sweep (`node-cron`, default `*/15 * * * * *`) + startup catch-up calling `phaseService.finalizeExpiredActivePhases()`.
- **External Integrations:**
  - Google Gemini SDK (`@google/genai`) in [support.service.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.service.js) with primary/fallback models and 10s `AbortSignal.timeout`.
  - Redis (`redis` + `@socket.io/redis-adapter`) in `cacheService.js`, `rateLimit.middleware.js`, and `socket.js`.
