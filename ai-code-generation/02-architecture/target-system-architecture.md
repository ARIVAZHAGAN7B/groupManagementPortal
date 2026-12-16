# Target System Architecture

> **Status:** `[Proposed]` — Recommendations grounded in verified architectural gaps in the current codebase. Items requiring product/engineering trade-offs are tagged `[NEEDS DEVELOPER DECISION]`.

---

## 1. Proposed Short-Term Architectural Improvements `[Proposed]`

These fixes resolve verified correctness, multi-worker consistency, and security issues without changing the modular monolith topology:

1. **Centralize Configuration & Snapshot Caches into Redis (`cacheService.js`):**
   - Replace per-worker module-level maps in `systemConfig.service.js` (`cachedPolicy`, `cachedHolidays`), `phase.service.js` (`holidayCache`), and `realtime.repository.js` (`snapshotCache`) with `cacheService.getOrSet` + `cacheService.delPrefix` so cluster workers never serve stale policy/holidays for up to 5 minutes after an admin update.
2. **Unify Knex Migrations as True Single Source of Truth:**
   - Add missing schema tables (`hubs`, `hub_membership`, `event_hub_access`, `event_team_invitations`, `on_duty_requests`, `activity_points_write_log`) and the 5 missing performance indexes (`applyPerformanceIndexes.js` items 19–23) into versioned Knex migrations, and remove startup `runMigrations()` from every worker in favor of Worker-1 or a pre-deploy migration job `[NEEDS DEVELOPER DECISION]`.
3. **Protect Uploaded Proof Files & Harden File Storage:**
   - Replace unauthenticated `express.static("/uploads")` with an authenticated controller endpoint checking admin or team-member authorization, and validate file magic bytes (`%PDF`, JPEG/PNG/WEBP headers) in `onDuty.service.js`.
4. **Fix Cross-Module Cache Invalidation & Transactional Boundaries:**
   - Invalidate `groups:` cache from `membership.service.js`, `joinRequest.service.js`, `groupSwitch.service.js`, `groupTierRequest.service.js`, `groupTierChange`, and `teamChangeTier`.
   - Wrap `joinGroupService`, `leaveGroupService`, `setPhaseTargets`, `updateTeamMember`, and `section` membership writes in `db.getConnection()` transactions with `FOR UPDATE` locks.
5. **Standardize Frontend State & TypeScript Tooling:**
   - Finish retiring legacy Redux slices (`phaseSlice.js`, `studentMembershipSlice.js`, `adminNotificationsSlice.js`, `profileSlice.js`) in favor of `sharedApi` (RTK Query).
   - Add `tsconfig.json` (`checkJs: false`, `noEmit: true`) and update `client/eslint.config.js` to lint `**/*.{js,jsx,ts,tsx}`.

---

## 2. Proposed Long-Term / Scalability Architecture `[Proposed]` `[NEEDS DEVELOPER DECISION]`

```mermaid
flowchart LR
    CDN["CDN / Object Storage<br/>S3 / R2 for OD Proofs"]
    LB["Load Balancer<br/>Sticky/Stateless HTTP + WS"]
    API["Stateless API Nodes<br/>Express 5 + Socket.IO"]
    Worker["Dedicated Job Worker<br/>Phase Finalization + Rank Reviews"]
    Redis[("Managed Redis<br/>Cache + Rate Limit + WS Pub/Sub")]
    DB[("Managed MySQL 8<br/>Primary + Read Replica")]

    LB --> API
    API --> Redis
    API --> DB
    API --> CDN
    Worker --> DB
    Worker --> Redis
```

- **Object Storage for OD Proofs:** Move `server/uploads/on-duty-proofs/` to S3-compatible object storage when scaling beyond a single container/VM (currently local disk breaks multi-host horizontal scaling).
- **Dedicated Background Worker Process:** Extract `phaseEndScheduler`, `phaseFinalization.cron`, and heavy `evaluatePhaseEligibility` / `syncPendingGroupRankReviews` runs out of HTTP Worker 1 into a dedicated worker process or BullMQ queue if student counts scale significantly.
- **Health & Observability Stack:** Add `/healthz` & `/readyz` probes, structured JSON logging (`pino`), and real request telemetry for `systemMetrics` instead of `null` telemetry fields.
