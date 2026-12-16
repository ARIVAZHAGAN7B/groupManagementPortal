# Performance Testing Standards

> **Source of Truth:** [server/scripts/load-test.js](file:///home/arivu/groupManagementPortal/server/scripts/load-test.js), [server/scripts/quickBench.js](file:///home/arivu/groupManagementPortal/server/scripts/quickBench.js), [server/scripts/checkMySqlTuning.js](file:///home/arivu/groupManagementPortal/server/scripts/checkMySqlTuning.js), [docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md](file:///home/arivu/groupManagementPortal/docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md).

---

## 1. Existing Performance & Load Test Tools [Verified]

### A. `k6` Ramping-Arrival-Rate Load Test (`server/scripts/load-test.js`)
- **Profile:** Ramps `100 -> 250 -> 500` RPS (`maxVUs: 1500`) across 4 read endpoints:
  - `GET /api/eligibility/my-dashboard-summary` (60%)
  - `GET /api/groups/` (25%)
  - `GET /api/auth/me` (10%)
  - `GET /api/eligibility/leaderboards` (5%)
- **Thresholds Defined:** `http_req_duration`: `p(95) < 300ms`, `p(99) < 800ms`; `http_req_failed`: `rate < 0.01`.
- **Execution:**
  ```bash
  k6 run -e BASE_URL=http://localhost:5000 -e AUTH_TOKEN=<jwt_cookie_value> server/scripts/load-test.js
  ```
  *(Note: Temporarily disable or raise rate limits via `RATE_LIMIT_ENABLED=false` when benchmarking raw throughput, since `globalApi` caps at 300 req/min per user/IP.)*

### B. Node Async Benchmark (`server/scripts/quickBench.js`)
- **Profile:** Fires 100 concurrent workers for 10 seconds against `/api/groups`, `/api/phases/current`, and `/api/eligibility/leaderboards` with a signed `SYSTEM_ADMIN` cookie.
- **Execution Caveat [Verified]:** Must be run from the repository root (`node server/scripts/quickBench.js`) because line 2 loads `server/.env` via relative path; running from inside `server/` falls back to a hardcoded dev secret.

### C. MySQL Tuning Audit (`server/scripts/checkMySqlTuning.js`)
- Checks `innodb_buffer_pool_size`, `max_connections`, `thread_cache_size`, `innodb_flush_log_at_trx_commit`, and InnoDB buffer pool hit rate.

---

## 2. When Performance Testing Is Required `[Proposed]`

Run `quickBench.js` or `k6` (against seeded 1,000-user data via `npm run seed`) before merging changes to:
- `GROUP_OVERVIEW_SELECT` or leaderboard SQL queries.
- `cacheService.js`, `rateLimit.middleware.js`, or `cluster.js` concurrency settings.
- `evaluatePhaseEligibility` or `syncPendingGroupRankReviews` batch algorithms.
