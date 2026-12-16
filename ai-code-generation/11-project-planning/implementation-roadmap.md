# Implementation Roadmap

> **Status:** `[Proposed]` — Prioritized sequence of stabilization, security, consistency, and testing milestones derived directly from the repository audit. Confirm priority and scope with the engineering lead (`[NEEDS DEVELOPER DECISION]`).

---

## Phase 1: Critical Bug Fixes & Schema Parity (Immediate / Pre-Feature Work)
1. **Fix `eligibility.repository.js:1406-1413` (`getGroupLeaderboardByPhase`):** Replace non-existent `gep.created_at` with `gep.calculated_at` and pass both `[startAt, endAt]` binding pairs.
2. **Unify Knex Migrations (`server/migrations/`):** Add a migration covering the 4 missing `.schema.sql` modules (`hub`, `eventTeamInvitation`, `onDuty`, `activityPointsWrite`) and 5 missing indexes from `applyPerformanceIndexes.js`, plus `event_rounds.od_proof_required` in `CREATE TABLE`.
3. **Align `STUDENT` vs `CAPTAIN` Role Checks:** Resolve `[NEEDS DEVELOPER DECISION]` on `users.role` and fix `GET /api/group-tier-requests/my`, `PUT /api/groups/:id/application-settings`, `PUT /api/membership/group/:groupId/rank-rules`, `server/getProfiles.js`, and `support.service.js`.
4. **Fix Missing Cache Invalidations & Transaction Races:**
   - Invalidate `groups:` cache in `groupSwitch.service.js`, `membership.service.js`, `joinRequest.service.js`, `groupTierRequest.service.js`, and `teamChangeTier.service.js`.
   - Invalidate `phases:`/`leaderboard:` in `phase.service.js:setPhaseTargets`.
   - Wrap `joinGroupService`, `leaveGroupService`, `setPhaseTargets`, `updateTeamMember`, `section` membership writes, and `findByIdTx` (`FOR UPDATE`) in proper transactions.

## Phase 2: Security & Tooling Hardening
1. **Protect `/uploads` & Verify File Magic Bytes:** Move OD proof access behind an authenticated ownership-checked endpoint and validate PDF/JPEG/PNG/WEBP headers.
2. **Fix Input/Ownership Validation Gaps:** Restrict `event.service.js` `normalizeUrl` to `http:`/`https:`, add `http`/`csrf`/security headers (`helmet`), scope `GET /api/teams/:id/memberships` and `/api/eligibility/*` captain reads, cap `searchEventRegistrationCandidates` limit, and add Joi validation to `register`, `phase`, `onDuty`, `support` message length.
3. **Enable TypeScript & ESLint Coverage:** Add `client/tsconfig.json`, include `**/*.{js,jsx,ts,tsx}` in `client/eslint.config.js`, and add `tsc --noEmit` to `.github/workflows/ci.yml`.

## Phase 3: Performance, UI Consistency & Test Coverage
1. **Eliminate N+1 Queries & Stale Per-Worker Caches:** Batch-load `onDuty.service.js:getEventsWithOdDetails` and `team.service.js:searchEventRegistrationCandidates`; migrate `systemConfig`, `phase` holidays, and `realtime.repository` caches to `cacheService` (Redis).
2. **Retire Legacy Frontend Slices & Render-Phase `setState`:** Migrate `changeDayManagement.tsx`, `myGroup.jsx`, `allGroups.jsx`, and `teamRequests.jsx` fully to `sharedApi`; fix render-phase `setState` in `adminLayout.jsx`, `studentLayout.jsx`, `useClientPagination.js`.
3. **Expand Test Suite & CI:** Add MySQL-backed integration tests in CI, unit tests for `membership`/`phase`/`eligibility`/`onDuty`/`group`, and Vitest + Playwright smoke tests.
