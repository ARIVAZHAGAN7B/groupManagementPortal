# Monitoring and Observability

> **Source of Truth:** [systemMetrics](file:///home/arivu/groupManagementPortal/server/modules/systemMetrics/systemMetrics.service.js), [config/db.js](file:///home/arivu/groupManagementPortal/server/config/db.js), [realtime/socket.js](file:///home/arivu/groupManagementPortal/server/realtime/socket.js), [utils/cacheService.js](file:///home/arivu/groupManagementPortal/server/utils/cacheService.js), [audit.service.js](file:///home/arivu/groupManagementPortal/server/modules/audit/audit.service.js).

---

## 1. Current Observability Capabilities [Verified]

1. **System Metrics API (`GET /api/system-metrics/summary`, Admin-only):**
   - User role & status counts (`users` table).
   - MySQL pool metrics (`db.getPoolMetrics()`): `connection_limit`, `total_connections`, `active_connections`, `idle_connections`, `queued_requests`, `wait_for_connections`.
   - Socket.IO connection counts (`getRealtimeSummary()`): `authenticated_connections`, `admin_connections` *(note: per-worker counts unless aggregated across Redis adapter)*.
   - **Unimplemented Telemetry Fields:** `telemetry.api_usage_per_hour`, `error_rate`, and `failed_operations` explicitly return `null` with an `instrumentation_note`.
2. **Cache Telemetry (`cacheService.getStats()`):** Tracks in-process `hits`, `misses`, `memoryKeysCount`, `redisConnected` (not currently exposed via an HTTP endpoint).
3. **Audit Trail (`GET /api/audit-logs`):** Persists actor, action, entity, reason code, JSON details, IP, and timestamp.
4. **Stdout / Stderr Logs:** Process lifecycle (`[Cluster Primary]`, `[Cluster Worker]`), DB connectivity, scheduler/cron errors, Redis fallback warnings, and `[Unhandled Error]` stack traces (non-production).

---

## 2. Observability Gaps & Proposed Improvements `[Proposed]`

- **Missing Health/Readiness Endpoint:** Add `GET /api/health` (liveness + DB `SELECT 1` + Redis ping) for Docker/load-balancer healthchecks.
- **No Request-Level Telemetry or APM:** Add lightweight HTTP request duration/status counters and structured JSON logging (`pino`) to populate `systemMetrics.telemetry` and correlate multi-worker cluster logs.
- **Background Job Visibility:** Expose `phase_end_jobs` status (`PENDING`/`RUNNING`/`attempts`/`last_error`) on Admin Phase History or System Metrics so failed phase finalizations are immediately visible.
