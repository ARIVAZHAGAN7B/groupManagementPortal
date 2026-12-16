# Current System Architecture

> **Status:** Verified directly from source code (`server/`, `client/`, `docker-compose.yml`).

---

## 1. High-Level Topology [Verified]

GM Portal is a **modular monolith** backend (clustered Express 5 + Socket.IO) paired with a **Vite + React 19 SPA** frontend, backed by **MySQL 8** and optional **Redis 7**, served behind **Nginx** in containerized deployments.

```mermaid
flowchart TB
    Browser["Client Browser<br/>React 19 + Redux Toolkit + RTK Query + Socket.IO Client"]

    subgraph Edge["Docker / Reverse Proxy (client/nginx.conf)"]
        Nginx["Nginx :80<br/>SPA Static Assets + gzip<br/>limit_req: api_edge 60r/s, socket_edge 20r/s"]
    end

    subgraph Cluster["Node.js Cluster (server/cluster.js)"]
        Master["Cluster Primary<br/>Forks WEB_CONCURRENCY workers (max 8)"]
        W1["Worker 1 (server.js)<br/>Express 5 + Socket.IO<br/>+ phaseEndScheduler & node-cron"]
        WN["Workers 2..N (server.js)<br/>Express 5 + Socket.IO"]
    end

    subgraph Data["Persistence & Cache"]
        MySQL[("MySQL 8.0<br/>41 InnoDB Tables<br/>mysql2 pool + Knex migrations")]
        Redis[("Redis 7 (Optional)<br/>cacheService + rateLimit + Socket.IO adapter<br/>(In-memory fallback if omitted)")]
        Uploads["Local Disk<br/>server/uploads/on-duty-proofs/"]
    end

    Ext["Google Gemini API<br/>@google/genai (Optional)<br/>gemini-3.5-flash / flash-lite"]

    Browser -->|HTTP /api/* & WS /socket.io/*| Nginx
    Nginx -->|proxy_pass| W1
    Nginx -->|proxy_pass| WN
    Master --> W1
    Master --> WN
    W1 --> MySQL
    WN --> MySQL
    W1 --> Redis
    WN --> Redis
    W1 --> Uploads
    WN --> Uploads
    W1 -.->|HTTPS| Ext
    WN -.->|HTTPS| Ext
```

---

## 2. Runtime Process Architecture [Verified]

1. **Single-Process Mode (`npm start` / `npm run dev`):** Runs [server/server.js](file:///home/arivu/groupManagementPortal/server/server.js) directly (`!cluster.isWorker` is `true`, so schedulers and crons run in-process).
2. **Clustered Mode (`npm run start:cluster` / Docker `CMD`):** Runs [server/cluster.js](file:///home/arivu/groupManagementPortal/server/cluster.js), which forks `WEB_CONCURRENCY || WORKERS || min(8, os.cpus().length || 4)` worker processes and respawns dead workers automatically.
3. **Worker-1 Singleton Guard:** Inside `server.js`, only `!cluster.isWorker || cluster.worker?.id === 1` starts:
   - `startPhaseEndScheduler()` ([phaseEndScheduler.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseEndScheduler.js))
   - `startPhaseFinalizationCron()` ([phaseFinalization.cron.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseFinalization.cron.js))
   - Non-blocking startup warmups (`membershipService.syncPendingGroupRankReviews()`, `eligibilityService.syncStoredEligibilityPointAllocationsForAllPhases()`)
   - *Note:* All workers run `await runMigrations()` on startup (`server/server.js:30`) before opening the HTTP listener.

---

## 3. Communication & Real-Time Architecture [Verified]

- **REST API:** JSON over HTTP(S) using Axios (`withCredentials: true`) with HTTP-only `token` JWT cookies. Static uploads (`/uploads/*`) are served via `express.static`.
- **WebSockets (`Socket.IO`):**
  - Authenticated on handshake via `cookie.parse(socket.handshake.headers.cookie).token` ([server/realtime/socket.js](file:///home/arivu/groupManagementPortal/server/realtime/socket.js)).
  - Rooms managed per connection: `authenticated`, `admins` (for admins), `user:<userId>`, `role:<ROLE>`, `student:<studentId>`, `group:<groupId>` (for each active group), `team:<teamId>` (for each active team).
  - Multi-worker fan-out uses `@socket.io/redis-adapter` when `REDIS_URL` is configured.
  - Client emits `"realtime:sync"` on connect; backend emits `realtime:*` domain events and calls `syncStudentRooms(studentId)` whenever group/team memberships change.

---

## 4. Caching & Rate-Limiting Architecture [Verified]

- **Cache Layer ([cacheService.js](file:///home/arivu/groupManagementPortal/server/utils/cacheService.js)):**
  - Read-through `getOrSet` + prefix invalidation `delPrefix` backed by Redis (`SCAN` + `DEL`) when `REDIS_URL` is active, otherwise per-worker in-memory `Map`.
  - **Currently cached endpoints:** `groups:catalogue` (8s), `phases:current` (30s), `leaderboard:*` (15s).
  - **Local in-memory module caches (NOT Redis-backed):** `systemConfig.service.js` (5m `cachedPolicy`/`cachedHolidays`), `phase.service.js` (`holidayCache`), `realtime.repository.js` (15s `snapshotCache`).
- **Rate Limiting ([rateLimit.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/rateLimit.middleware.js)):**
  - 4-tier fixed-window limiters using atomic Redis Lua `INCR`/`PEXPIRE` (with per-worker memory `Map` fallback, failing open on Redis errors).
