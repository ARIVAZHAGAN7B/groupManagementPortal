# Database Migration Guidelines

> **Source of Truth:** [server/migrations/README.md](file:///home/arivu/groupManagementPortal/server/migrations/README.md), [server/knexfile.js](file:///home/arivu/groupManagementPortal/server/knexfile.js), [server/scripts/runMigrations.js](file:///home/arivu/groupManagementPortal/server/scripts/runMigrations.js), [server/scripts/applySchema.js](file:///home/arivu/groupManagementPortal/server/scripts/applySchema.js), [server/scripts/schemaFiles.js](file:///home/arivu/groupManagementPortal/server/scripts/schemaFiles.js).

---

## 1. Current State & Critical Discrepancy [Verified]

There are currently **two schema application mechanisms** in `server/`:

1. **Knex Migrations (`npm run migrate` / auto-executed on `server.js` startup):**
   - `20260401000000_initial_schema.js`: runs **16** `.schema.sql` files (`34` tables).
   - `20260401000001_performance_indexes.js`: applies **18** indexes.
   - `20261211000000_support_triage_tickets.js`: applies `support.schema.sql` (`1` table).
2. **Raw SQL Script Runner (`npm run schema:apply` & `npm run indexes:apply`):**
   - `server/scripts/schemaFiles.js`: runs all **21** `.schema.sql` files (`41` tables).
   - `server/scripts/applyPerformanceIndexes.js`: applies all **23** performance indexes.

**CRITICAL GAP [Verified]:** Running `npm run migrate` alone on an empty database **omits 4 schema files (6 tables)** and **5 indexes**:
- Missing tables: `hubs`, `hub_membership`, `event_hub_access` (`hub.schema.sql`), `event_team_invitations` (`eventTeamInvitation.schema.sql`), `on_duty_requests` (`onDuty.schema.sql`), `activity_points_write_log` (`activityPointsWrite.schema.sql`).
- Missing indexes: `idx_group_points_group_student_points`, `idx_od_admin_status_event`, `idx_audit_entity_time`, `idx_audit_actor_time`, `idx_bph_student_points`.

---

## 2. Mandatory Migration Rules for Developers & AI Agents [Verified + Proposed]

1. **Never edit database schemas manually in MySQL without a migration.**
2. **Never modify already-committed historical Knex migrations** (`20260401000000_*`, `20260401000001_*`, `20261211000000_*`) once deployed; always create a new timestamped migration:
   ```bash
   cd server
   npx knex migrate:make <descriptive_snake_case_name> --knexfile knexfile.js
   ```
3. **Write idempotent DDL where practical** (check `information_schema.columns` / `information_schema.statistics` or `hasTable` / `hasColumn` in Knex) because environments created via `schema:apply` may already contain tables or columns before migrations run.
4. **Implement `down(knex)`** for new migrations whenever safe rollback is possible, and set `exports.config = { transaction: false }` if issuing DDL statements that cause implicit commits in MySQL (e.g., `CREATE TABLE`, `ALTER TABLE`).
5. **Keep `.schema.sql` files and `schemaFiles.js` synchronized** alongside any new Knex migration until `[NEEDS DEVELOPER DECISION]` resolves whether to deprecate `applySchema.js` and add a catch-up Knex migration for the 6 missing tables and 5 missing indexes.
6. **Check cluster startup behavior:** Currently every worker in `server/cluster.js` invokes `await runMigrations()` at boot (`server/server.js:30`). Keep migrations fast and idempotent (or move `runMigrations()` behind Worker 1 / a pre-start step `[Proposed]`).
