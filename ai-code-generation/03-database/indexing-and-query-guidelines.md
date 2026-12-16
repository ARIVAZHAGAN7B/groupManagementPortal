# Indexing and Query Guidelines

> **Source of Truth:** `server/sql/performance-indexes.sql`, `server/scripts/applyPerformanceIndexes.js`, `server/migrations/20260401000001_performance_indexes.js`, `server/utils/pagination.js`, `docs/PERFORMANCE-ARCHITECTURE-AND-SCALING.md`.

---

## 1. Index Architecture & Discrepancy Alert [Verified]

All base `.schema.sql` files include composite indexes for core lookups, and `applyPerformanceIndexes.js` / `performance-indexes.sql` define **23 indexes** across 13 tables:

- **18 indexes** are present in base `.schema.sql`, `20260401000001_performance_indexes.js`, `performance-indexes.sql`, and `applyPerformanceIndexes.js`.
- **5 indexes** exist **ONLY** in `performance-indexes.sql` and `applyPerformanceIndexes.js` (missing from `20260401000001_performance_indexes.js`):
  1. `group_points`: `idx_group_points_group_student_points (group_id, student_id, points)`
  2. `on_duty_requests`: `idx_od_admin_status_event (admin_status, event_id)`
  3. `audit_logs`: `idx_audit_entity_time (entity_type, created_at)`
  4. `audit_logs`: `idx_audit_actor_time (actor_user_id, created_at)`
  5. `base_point_history`: `idx_bph_student_points (student_id, points)`

---

## 2. Query Optimization Rules for AI & Developers [Verified + Proposed]

### 1. Always Use Parameterized Queries
Every query in `*.repository.js` MUST pass `?` placeholders to `executor.query(sql, params)`. Never interpolate user input into SQL strings. Dynamic `IN (...)` clauses must build `placeholders = ids.map(() => "?").join(", ")` and pass values in the params array (as done in `register.controller.js`).

### 2. Preserve Optimized Derived-Table Patterns (`GROUP_OVERVIEW_SELECT`)
In [group.repository.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.repository.js), `GROUP_OVERVIEW_SELECT` aggregates `group_points` once (`ap.total_points`) and joins `group_eligibility_point_totals` (`gept`) to avoid scanning `group_points` twice. Do not re-introduce duplicate `SUM(points)` subqueries or correlated subqueries in `SELECT`.

### 3. Avoid N+1 Queries
- **Verified Anti-Patterns Currently in Codebase (Do Not Copy):**
  - `onDuty.service.js:466-504` (`getEventsWithOdDetails`) executes `getRoundsByEventId` and `listRequests` inside `events.map(async ...)`.
  - `team.service.js:711-730` (`searchEventRegistrationCandidates`) calls `ensureStudentEligibleForEvent` (2 queries per student) in a loop.
- **Required Pattern:** Batch-load child rows via `WHERE parent_id IN (...)` or SQL `JOIN` / `GROUP BY` aggregations before mapping in JS.

### 4. Pagination Standards ([server/utils/pagination.js](file:///home/arivu/groupManagementPortal/server/utils/pagination.js))
Use `parsePaginationQuery(req.query, { defaultPage: 1, defaultLimit: 30, maxLimit: 200 })` and `buildPaginatedResponse({ items, total, page, limit })` on new list endpoints rather than returning unbounded result sets. Always cap `LIMIT` (e.g., `searchEventRegistrationCandidates` currently lacks a `maxLimit` cap).

### 5. Transaction Boundaries & Row Locking (`FOR UPDATE`)
- Any multi-step read-then-write mutation (capacity checks, balance updates, leadership slot uniqueness, status transitions) MUST acquire a connection (`const conn = await db.getConnection()`), call `await conn.beginTransaction()`, lock target rows with `SELECT ... FOR UPDATE`, pass `conn` as the `executor` argument to repository functions, and release `conn.release()` in `finally` with `await conn.rollback()` in `catch`.
- Never mix pool queries (`db.query(...)`) inside an open `conn` transaction when reading or mutating the same locked entities (currently a bug in `teamChangeTier.service.js` calling `eligibilityService.evaluatePhaseEligibility` without `conn`).

### 6. Select Only Needed Columns & Index-Friendly Predicates
- Avoid `SELECT *` on wide tables (`events`, `support_triage_tickets`, `audit_logs`) in list endpoints.
- Wrap column expressions carefully: wrapping indexed datetime columns in `COALESCE(activity_at, created_at)` (as in `eligibility.repository.js`) prevents B-tree index range scans on that column; when adding new time-windowed queries, prefer direct indexed columns or verify query plans with MySQL `EXPLAIN` before adding indexes.

### 7. Never Add Unjustified Indexes
Before adding an index in a migration, verify the exact `WHERE`, `JOIN`, and `ORDER BY` clauses of the target repository queries and confirm selectivity (`EXPLAIN`).
