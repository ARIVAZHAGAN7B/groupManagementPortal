# Naming Conventions

Derived directly from verified filenames, database identifiers, and symbol conventions across `server/` and `client/`.

---

## 1. File & Directory Naming [Verified]

| Scope | Convention | Verified Examples |
| --- | --- | --- |
| **Backend Module Folders** | `camelCase` | `joinRequest/`, `eventTeamInvitation/`, `teamChangeTier/`, `activityPointsWrite/` |
| **Backend Module Files** | `<module>.<layer>.js` / `.sql` | `group.routes.js`, `group.controller.js`, `group.service.js`, `group.repository.js`, `group.validation.js`, `group.schema.sql` |
| **Backend Tests** | `<subject>.test.js` in `server/__tests__/` | `api.test.js`, `cacheService.test.js`, `supportTriage.test.js` |
| **Migrations** | `YYYYMMDDHHMMSS_<snake_case>.js` | `20260401000000_initial_schema.js`, `20261211000000_support_triage_tickets.js` |
| **Frontend Pages** | `camelCase.jsx` (legacy) or `PascalCasePage.jsx` (newer subpages) | `myGroup.jsx`, `adminDashboard.jsx`, `GroupManagementPage.jsx`, `EventDetailsPage.jsx` |
| **Frontend Components** | `PascalCase.jsx` | `AdminWorkspaceHero.jsx`, `StatusBadge.jsx`, `MyGroupMembersSection.jsx` |
| **Frontend Constants & Utils** | `<domain>.constants.js` / `<domain>.utils.js` | `allGroups.constants.js`, `onDuty.utils.js`, `PhaseConfigurationUtils.js` |
| **Frontend Services & Hooks** | `<domain>.api.js` / `use<Name>.js(x)` | `groups.api.js`, `onDuty.api.js`, `useRealtimeEvents.js`, `useDebouncedValue.js` |

> **Rule for New Frontend Pages:** Use `PascalCase` for new component files (`MyFeaturePage.jsx`) or match the parent subfolder (`pages/<domain>/<Domain>Page.jsx`), and always export default for `React.lazy` compatibility.

---

## 2. Database & API Identifier Naming [Verified]

- **SQL Tables & Columns:** `snake_case`, lowercase (e.g., `group_tier_change_requests`, `this_phase_base_points`, `od_proof_required`).
- **SQL Constraints & Indexes:**
  - Primary keys: `<singular_entity>_id` (or `id`).
  - Unique keys: `uq_<table>_<cols>` or `uniq_<table>_<cols>`.
  - Foreign keys: `fk_<child>_<parent>`.
  - Indexes: `idx_<table>_<cols>`.
- **REST Routes:** `kebab-case` plural nouns (`/api/join-requests`, `/api/event-team-invitations`, `/api/audit-logs`).
- **JSON Payloads:** `snake_case` for domain fields (`group_id`, `requested_role`, `is_eligible`, `round_mode`); `camelCase` only in auth/session/profile (`userId`, `sessionExpiresAt`, `studentId`).
- **Socket.IO Events:** `realtime:<kebab-case-domain>` (e.g., `realtime:join-requests`, `realtime:team-memberships`).
- **Audit Actions & Reason Codes:** `UPPER_SNAKE_CASE` (e.g., `BASE_POINTS_RECORDED`, `GROUP_ACTIVATED_OVERRIDE`, `ADMIN_OVERRIDE`).

---

## 3. JavaScript Symbols [Verified]

- **Variables & Functions:** `camelCase` (`getCurrentPhase`, `evaluatePhaseEligibility`, `normalizeGroupPayload`).
- **Boolean Helpers & Predicates:** `is*`, `has*`, `can*`, `ensure*` (throws on violation), `resolve*` (`isSessionExpired`, `ensureAdminActor`, `resolveActivationStatus`).
- **Repository Transaction Functions:** Suffix `Tx` or `ForUpdate` when taking a transaction `conn` or locking rows (`findByIdTx`, `findByIdForUpdate`, `lockGroupById`).
- **Constants & Enums:** `UPPER_SNAKE_CASE` (`ADMIN_ROLES`, `LEADERSHIP_ROLES`, `CLIENT_CACHE_TAGS`, `REALTIME_EVENTS`).
