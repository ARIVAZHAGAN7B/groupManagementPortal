# Data Flow & Propagation

---

## 1. Read & Write Caching Data Flow [Verified]

```mermaid
flowchart LR
    Client["Client Browser"] -->|"1. GET /api/groups (cachedGet)"| ClientCache{"Client Cache<br/>RTK Query (120s) +<br/>localStorage/Memory (30s-10m)"}
    ClientCache -- Hit --> Client
    ClientCache -- Miss --> API["Express Worker"]
    API -->|"2. cacheService.getOrSet"| ServerCache{"Redis / Memory<br/>groups:catalogue (8s)<br/>phases:current (30s)<br/>leaderboard:* (15s)"}
    ServerCache -- Hit --> API
    ServerCache -- Miss --> MySQL[("MySQL 8")]
    MySQL --> ServerCache --> ClientCache --> Client
```

### Mutation Invalidation Flow [Verified]
1. Client mutation executes via `postWithInvalidation` / `putWithInvalidation` / `deleteWithInvalidation` (`client/src/lib/api.ts`), clearing matching `CLIENT_CACHE_TAGS`.
2. Backend service commits MySQL changes (ideally inside a transaction) and calls `cacheService.delPrefix(...)` (`groups:`, `phases:`, `leaderboard:`).
3. Backend controller logs to `audit_logs` (`auditService.logActionSafe`) and emits `realtime:*` via `server/realtime/events.js`.
4. Connected clients receive the Socket.IO event via `useRealtimeEvents(...)` and trigger RTK Query `refetch()` / state reload.

---

## 2. Points & Eligibility Data Propagation [Verified]

```mermaid
flowchart TD
    Admin["Admin: POST /api/eligibility/base-points"] --> BPH["INSERT base_point_history"]
    Admin --> BP["UPSERT base_points.total_base_points"]
    Admin --> CheckMem{"Active membership at activity_at?"}
    CheckMem -- Yes --> GP["INSERT group_points"]
    CheckMem -- No --> SkipGP["No group points added"]

    PhaseEnd["Phase Finalization / Manual Evaluate"] --> EvalInd["Compute phase base_points vs individual_phase_target"]
    PhaseEnd --> EvalGrp["Compute phase group_points vs phase_targets[tier]"]
    EvalInd --> IE["UPSERT individual_eligibility + individual_eligibility_points (1.2x bonus)"]
    EvalGrp --> GE["UPSERT group_eligibility + group_eligibility_points (1.1x-1.4x bonus)"]
    IE --> IET["Recalculate individual_eligibility_point_totals"]
    GE --> GET["Recalculate group_eligibility_point_totals"]
    IE --> APW["INSERT activity_points_write_log"]
    GE --> APW
```

---

## 3. Error Propagation Flow [Verified]

- **Validation Layer (`*.validation.js`):** Returns `400 { message }` immediately before entering controller/service.
- **Service Layer (`*.service.js`):** Throws `new Error("...")` (occasionally with `error.status` or `error.statusCode`), rolling back any active MySQL transaction (`await conn.rollback()`) in `catch` and releasing `conn.release()` in `finally`.
- **Controller Layer (`*.controller.js`):** Catches errors locally in `try/catch` and responds with `400`/`403`/`404`/`500` using `{ message: err.message }` (or `{ error: err.message }` in `group`, `phase`, `team`, `hub`, `section`, `event`, `onDuty`, `audit`, `systemConfig`, `systemMetrics`, `teamChangeTier`).
- **Express Global Error Handler (`server/app.js:94-122`):** Catches uncaught errors or `next(err)` calls, returning `{ success: false, message }` (with `stack` and `details` omitted when `NODE_ENV === "production"`).
- **Client Interceptors (`AuthContext.jsx`):** Intercepts `401`/`403` token-auth failures globally to reset session; page components parse `error?.response?.data?.message || error?.response?.data?.error || error?.message`.
