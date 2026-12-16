# Performance Guidelines

> **Source of Truth:** `docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md`, `server/utils/cacheService.js`, `server/config/db.js`, `server/scripts/load-test.js`, `client/vite.config.js`, `client/src/lib/api.ts`.

---

## 1. Frontend Performance Standards [Verified + Proposed]

### Verified Current Optimizations
- **Route-Level Lazy Loading:** All 31 admin pages and 19 student pages load via `React.lazy` + `<Suspense>` (`adminRoutes.jsx`, `studentRoutes.jsx`).
- **Vendor Chunk Splitting ([vite.config.js](file:///home/arivu/groupManagementPortal/client/vite.config.js)):** Isolates `router`, `state`, `mui`, `network`, and `vendor` chunks for long-term browser caching.
- **Debouncing & Client Caching:** `useDebouncedValue` (250ms) on search inputs, `useDebouncedCallback` (250ms) on realtime-triggered refetches, `cachedGet` (`SHORT: 30s`, `MEDIUM: 2m`, `LONG: 10m`), and RTK Query (`keepUnusedDataFor: 120s`).
- **Image Optimization:** Optimized asset variants exist (`gmp_icon.optimized.png`, `gmp_logo.optimized.png`).

### Rules for New Frontend Code
1. Always lazy-load new route pages in `adminRoutes.jsx` / `studentRoutes.jsx`.
2. Debounce search filters (`useDebouncedValue`, >= 250ms) and realtime event handlers (`useDebouncedCallback`).
3. Paginate large tables (`useClientPagination` or server-side `page` & `limit`) — never render 500+ DOM table rows at once.
4. Use `useMemo` / `useCallback` selectively for expensive derived arrays/aggregations (e.g., `adminDashboard.analytics.js`) or callbacks passed to memoized children — do not wrap trivial expressions unnecessarily.
5. Never trigger full `sharedApi.util.resetApiState()` except on auth identity changes (`App.jsx`); invalidate specific `tagTypes` or `CLIENT_CACHE_TAGS` instead.

---

## 2. Backend Performance Standards [Verified + Proposed]

### Verified Current Optimizations
- **Clustered Execution & Threadpool Tuning:** `cluster.js` (up to 8 workers) + `UV_THREADPOOL_SIZE` scaling (`server.js`) + `BULK_HASH_CONCURRENCY = 4` (`register.controller.js`).
- **Response Compression:** `compression()` in `server/app.js` + `gzip` in `client/nginx.conf`.
- **Read-Through Redis/Memory Caching (`cacheService.js`):**
  - `groups:catalogue` (`8s` TTL)
  - `phases:current` (`30s` TTL)
  - `leaderboard:*` (`15s` TTL)
- **Non-Blocking Startup Warmups:** `server.js` fires rank-review & eligibility-allocation warmups without blocking `httpServer.listen`.

### Rules for New Backend Code
1. **Cache hot read endpoints with `cacheService.getOrSet`** only when data tolerates short staleness (8s–30s) AND **invalidate via `cacheService.delPrefix(...)` in every mutating service** (fix missing invalidations in `groupSwitch`, `membership`, `joinRequest`, `groupTierRequest`, `teamChangeTier`, `setPhaseTargets`).
2. **Eliminate per-worker stale caches:** Use `cacheService` (Redis-backed) rather than module-level `Map`s for multi-worker consistency (`systemConfig`, `phase` holidays, `realtime.repository`).
3. **Never block the event loop:** Keep `bcrypt` calls off hot paths, cap batch sizes, and use `AbortSignal.timeout` on external API calls (10s in `support.service.js`).
4. **Apply `rateLimiters.adminHeavyRead` or `heavyEvaluation`** on expensive aggregation/evaluation endpoints.
5. **Paginate list endpoints** using `server/utils/pagination.js` (`maxLimit <= 200`).

---

## 3. Database Performance Standards [Verified + Proposed]

1. **Pool Budgeting:** Keep `WEB_CONCURRENCY * DB_CONNECTION_LIMIT` comfortably below MySQL `max_connections` (`DB_QUEUE_LIMIT` prevents unbounded memory growth under saturation).
2. **Prevent N+1 Queries:** Batch fetch related rows using `IN (...)` or `JOIN`s (remediate `onDuty.service.js:getEventsWithOdDetails` and `team.service.js:searchEventRegistrationCandidates`).
3. **Verify Query Plans:** Run `EXPLAIN` against seeded data (`npm run seed`, 900 students / 100 groups) for any new complex reporting query.
4. **Target Performance Baselines:**
   - **Verified Doc Baseline (`docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md`):** `quickBench.js` 8-worker local cluster: `1,234.4 RPS`, `70.22 ms` p50, `169.81 ms` p95, `0.00%` error rate.
   - **Load-Test Thresholds (`server/scripts/load-test.js`):** `p(95) < 300ms`, `p(99) < 800ms`, `< 1%` failures at up to 500 RPS.
   - **`[Proposed]` Uncached Write/Admin Endpoint Targets `[NEEDS DEVELOPER DECISION]`:** Set explicit SLAs (e.g., `p(95) < 500ms` standard CRUD, `< 2000ms` phase evaluation).
