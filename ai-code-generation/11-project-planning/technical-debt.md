# Technical Debt Inventory

All items below are **Verified** directly in source code or repository configuration during the audit.

---

## 1. Critical Bugs & Correctness Debt [Verified]

| ID | Area | Location | Description |
| --- | --- | --- | --- |
| `TD-01` | **SQL Bug** | `server/modules/eligibility/eligibility.repository.js:1389-1415` | `getGroupLeaderboardByPhase` queries non-existent `gep.created_at` (actual column is `calculated_at`) and passes only 1 pair of `[startAt, endAt]` for 2 `BETWEEN ? AND ?` clauses. |
| `TD-02` | **Migration Drift** | `server/migrations/20260401000000_initial_schema.js`, `20260401000001_performance_indexes.js` | Knex migrations omit 4 `.schema.sql` files (`hub`, `eventTeamInvitation`, `onDuty`, `activityPointsWrite` — 6 tables) and 5 performance indexes present in `applyPerformanceIndexes.js`. Also `event_rounds.od_proof_required` is missing from `CREATE TABLE` (added only via `ALTER TABLE`). |
| `TD-03` | **Role Mismatch** | `groupTierRequest.routes.js:43`, `group.routes.js`, `membership.routes.js`, `getProfiles.js`, `support.service.js` | Student captains hold `users.role='STUDENT'`, causing 403 on `CAPTAIN`-only routes (`GET /api/group-tier-requests/my`, `PUT /api/groups/:id/application-settings`, `PUT /api/membership/group/:id/rank-rules`), while `getProfiles.js` & `support.service.js` skip student context if `users.role='CAPTAIN'`. |
| `TD-04` | **Concurrency / Missing Tx** | `membership.service.js`, `joinRequest.repository.js:146`, `hub.service.js:357`, `team.service.js:1178`, `section.service.js`, `phase.service.js` | `joinGroupService`/`leaveGroupService`/`setPhaseTargets`/`updateTeamMember`/`section` lack transactions; `joinRequest` `findByIdTx` lacks `FOR UPDATE`; `hub` locks `hubs` instead of `students` (allowing >2 hubs per priority under concurrency). |
| `TD-05` | **Cache Staleness** | `groupSwitch.service.js`, `membership.service.js`, `joinRequest.service.js`, `groupTierRequest.service.js`, `teamChangeTier.service.js`, `phase.service.js`, `systemConfig.service.js` | Group/tier/membership mutations don't invalidate `groups:catalogue`; `setPhaseTargets` doesn't invalidate `phases:`/`leaderboard:`; `systemConfig` & `phase` holidays use per-worker memory caches not shared in `cluster.js`. |
| `TD-06` | **Timezone Mismatch** | `groupSwitch.service.js:6-10` vs `phase.service.js` / `membership.service.js` | `groupSwitch` uses UTC date (`toISOString().split("T")[0]`) while `phase`/`membership` use local server date for Change Day checks; `getCurrentPhase` SQL uses MySQL `NOW()`. |
| `TD-07` | **Group Status Drift** | `groupSwitch.service.js`, `membership.service.js`, `joinRequest.service.js` | Recalculate `sgroup.status` using only member counts without checking `require_leadership_for_activation` or preserving `ARCHIVED`/`FROZEN`. |

---

## 2. Security & Performance Debt [Verified]

| ID | Area | Location | Description |
| --- | --- | --- | --- |
| `TD-08` | **Unauthenticated Static Uploads** | `server/app.js:45-51` | `/uploads/*` serves OD proofs publicly without `authenticate` or ownership checks; `onDuty.service.js` doesn't check magic bytes. |
| `TD-09` | **N+1 Queries** | `onDuty.service.js:466-504`, `team.service.js:711-730` | `getEventsWithOdDetails` and `searchEventRegistrationCandidates` execute per-item queries inside loops; candidate search `limit` is uncapped. |
| `TD-10` | **Direct Join Bypass** | `team.service.js:1161-1176` | `POST /api/teams/:id/join` lets students join `EVENT` teams directly without `eventJoinRequest` or `eventTeamInvitation`. |
| `TD-11` | **Side-Effecting GETs** | `eventTeamInvitation.service.js`, `teamChangeTier.service.js`, `joinRequest.service.js` | `GET /event-team-invitations/my` updates expired rows; `ensureAdminActor` inserts missing `admins` rows during `GET` endpoints. |

---

## 3. Frontend, Tooling & Documentation Debt [Verified]

| ID | Area | Location | Description |
| --- | --- | --- | --- |
| `TD-12` | **TypeScript Blind Spot** | `client/eslint.config.js`, `client/` | 6 `.ts`/`.tsx` files exist with no `tsconfig.json` and ESLint globbing only `**/*.{js,jsx}`. |
| `TD-13` | **Dual Redux Patterns & Dead Code** | `client/src/store/slices/`, `useAxios.jsx`, `DashboardGate.jsx`, `index.css` | Legacy Redux slices overlap `sharedApi`; `useAxios.jsx` & `DashboardGate.jsx` are unused; `index.css` is 0 bytes; `@mui/material` & `@emotion/*` are installed but unused. |
| `TD-14` | **Render-Phase `setState` & Dark Mode Debt** | `adminLayout.jsx`, `studentLayout.jsx`, `useClientPagination.js`, `App.css`, legacy UI components | Render-phase `setState` calls; `App.css` uses `!important` attribute selectors to patch legacy `#1754cf` / light-only components (`AdminWorkspaceHero`, `AdminFilterControls`, `AdminPaginationBar`, `AdminMobileCards`, `Workspace*`, `SupportPage`); `students/sideBar.jsx` uses `utilityButtonClass` on `/support`; `LoginPage` `rememberMe` checkbox is a no-op. |
| `TD-15` | **Outdated Legacy Docs** | `docs/OD-APPROVAL-MANAGEMENT-GUIDE.md`, `docs/RENDER-DEPLOYMENT-GUIDE.md`, `docs/group-management-portal-project-report.md`, `server/.env.example` | Legacy docs contain contradicted claims (Faculty-before-HOD, zero N+1, no backend tests) and incomplete env tables; `server/.env.example` omits `REDIS_URL` & defaults `COOKIE_SECURE=true` which breaks local HTTP dev. |
