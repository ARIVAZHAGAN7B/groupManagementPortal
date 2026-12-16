# Database Overview

> **Source of Truth:** `server/config/db.js`, `server/knexfile.js`, `server/scripts/schemaFiles.js`, `server/sql/*.sql`, `server/modules/*/*.schema.sql`, `server/migrations/*`.

---

## 1. Engine, Driver & Charset [Verified]

- **Database Engine:** MySQL 8.0 (`mysql:8.0` in [docker-compose.yml](file:///home/arivu/groupManagementPortal/docker-compose.yml)).
- **Storage Engine & Collation:** All **41 tables** use `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`.
- **Node.js Driver:** `mysql2/promise` (`^3.17.2`) using raw parameterized SQL queries (`?` placeholders) in repository files (`*.repository.js`).
- **Migration Runner:** `knex` (`^3.3.0`) using `mysql2` client (`knexfile.js`, `knex_migrations` metadata table).
- **Timestamp Convention:** 39 tables use `DATETIME`; **exception:** `hubs` and `hub_membership` ([hub.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/hub/hub.schema.sql)) use `TIMESTAMP`.

---

## 2. Connection Pool Management [Verified]

Configured in [server/config/db.js](file:///home/arivu/groupManagementPortal/server/config/db.js) via [server/config/env.js](file:///home/arivu/groupManagementPortal/server/config/env.js):

| Pool Parameter | Env Variable | `.env.example` Default | `docker-compose.yml` Default |
| --- | --- | --- | --- |
| Wait for connections | `DB_WAIT_FOR_CONNECTIONS` | `true` | `true` |
| Max connections / worker | `DB_CONNECTION_LIMIT` | `10` | `12` |
| Max idle connections | `DB_MAX_IDLE` | `10` | `12` |
| Idle timeout (ms) | `DB_IDLE_TIMEOUT_MS` | `60000` | `60000` |
| Queue limit (`0` = unlimited) | `DB_QUEUE_LIMIT` | `0` | `100` |
| TCP KeepAlive | `DB_ENABLE_KEEPALIVE` | `true` | `true` |
| KeepAlive initial delay | `DB_KEEPALIVE_INITIAL_DELAY_MS` | `0` | `0` |
| TLS SSL (`rejectUnauthorized: false`) | `DB_SSL` | `true` | `false` |

> **Cluster Connection Budgeting [Verified]:** Because each worker in `server/cluster.js` creates its own pool, total max connections to MySQL = `WEB_CONCURRENCY * DB_CONNECTION_LIMIT` (plus Knex migration pool during startup). Ensure `MySQL max_connections` exceeds `(WEB_CONCURRENCY * DB_CONNECTION_LIMIT) + admin headroom`. Use `node server/scripts/checkMySqlTuning.js` to audit `max_connections` and `innodb_buffer_pool_size`.

---

## 3. Table Inventory by Domain (41 Tables Total) [Verified]

| Domain | Tables | Source Schema File |
| --- | --- | --- |
| **Core Auth** (3) | `users`, `students`, `admins` | [core-auth.schema.sql](file:///home/arivu/groupManagementPortal/server/sql/core-auth.schema.sql) |
| **Groups** (1) | `sgroup` | [group.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/group/group.schema.sql) |
| **Phases** (4) | `phases`, `phase_targets`, `individual_phase_target`, `phase_end_jobs` | [phase.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/phase/phase.schema.sql) |
| **System Config** (2) | `system_settings`, `holidays` | [systemConfig.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/systemConfig/systemConfig.schema.sql) |
| **Memberships & Ranks** (4) | `memberships`, `group_rank_rules`, `group_rank_rule_overrides`, `group_rank` | [membership.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.schema.sql) |
| **Requests & Tier Changes** (4) | `join_requests`, `leadership_role_requests`, `group_tier_change_requests`, `team_change_tier` | [joinRequest](file:///home/arivu/groupManagementPortal/server/modules/joinRequest/joinRequest.schema.sql), [leadershipRequest](file:///home/arivu/groupManagementPortal/server/modules/leadershipRequest/leadershipRequest.schema.sql), [groupTierRequest](file:///home/arivu/groupManagementPortal/server/modules/groupTierRequest/groupTierRequest.schema.sql), [teamChangeTier](file:///home/arivu/groupManagementPortal/server/modules/teamChangeTier/teamChangeTier.schema.sql) |
| **Points & Eligibility** (9) | `group_points`, `base_points`, `base_point_history`, `individual_eligibility`, `group_eligibility`, `individual_eligibility_points`, `individual_eligibility_point_totals`, `group_eligibility_points`, `group_eligibility_point_totals` | [groupPoint.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/groupPoint/groupPoint.schema.sql), [eligibility.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/eligibility/eligibility.schema.sql) |
| **Events, Teams, Hubs & OD** (11) | `events`, `event_rounds`, `hubs`, `hub_membership`, `event_hub_access`, `teams`, `team_membership`, `team_target`, `event_join_request`, `event_team_invitations`, `on_duty_requests` | [event](file:///home/arivu/groupManagementPortal/server/modules/event/event.schema.sql), [hub](file:///home/arivu/groupManagementPortal/server/modules/hub/hub.schema.sql), [team](file:///home/arivu/groupManagementPortal/server/modules/team/team.schema.sql), [teamTarget](file:///home/arivu/groupManagementPortal/server/modules/teamTarget/teamTarget.schema.sql), [eventJoinRequest](file:///home/arivu/groupManagementPortal/server/modules/eventJoinRequest/eventJoinRequest.schema.sql), [eventTeamInvitation](file:///home/arivu/groupManagementPortal/server/modules/eventTeamInvitation/eventTeamInvitation.schema.sql), [onDuty](file:///home/arivu/groupManagementPortal/server/modules/onDuty/onDuty.schema.sql) |
| **Logs & Support** (3) | `activity_points_write_log`, `audit_logs`, `support_triage_tickets` | [activityPointsWrite](file:///home/arivu/groupManagementPortal/server/modules/activityPointsWrite/activityPointsWrite.schema.sql), [audit](file:///home/arivu/groupManagementPortal/server/modules/audit/audit.schema.sql), [support](file:///home/arivu/groupManagementPortal/server/modules/support/support.schema.sql) |

---

## 4. Soft-Delete vs Hard-Delete Patterns [Verified]

- **Soft-Delete / Lifecycle Status Columns:**
  - `users.status`, `students.status`, `admins.status`: `'ACTIVE' | 'INACTIVE'` (note: `students` & `admins` also cascade-delete if `users` row is deleted).
  - `sgroup.status`, `teams.status`, `hubs.status`: `'ACTIVE' | 'INACTIVE' | 'FROZEN' | 'ARCHIVED'` (`DELETE` endpoints set `status = 'INACTIVE'`).
  - `events.status`: `'ACTIVE' | 'CLOSED' | 'INACTIVE' | 'ARCHIVED'` (`DELETE` endpoint sets `status = 'INACTIVE'`).
  - `memberships.status`, `team_membership.status`, `hub_membership.status`: `'ACTIVE' | 'LEFT'` with `leave_date`.
- **No `deleted_at` Column:** None of the 41 tables use a `deleted_at` timestamp; soft-deletion is uniformly modeled via `status` enums.
