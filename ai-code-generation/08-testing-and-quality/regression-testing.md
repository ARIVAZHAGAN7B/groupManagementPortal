# Regression Testing Standards

---

## 1. High-Regression Risk Areas in `groupManagementPortal` [Verified]

Based on cross-module coupling and historical bugs found during the repository audit, always regression-test these invariants when touching adjacent code:

1. **Auth & `STUDENT` vs `CAPTAIN` Role Checks:**
   - Any change to `auth.middleware.js`, `role.middleware.js`, `getProfiles.js`, or route `authorize(...)` must verify both standard `STUDENT` users acting as `memberships.role = 'CAPTAIN'` AND `ADMIN` / `SYSTEM_ADMIN`.
2. **Cache Invalidation (`cacheService` & `CLIENT_CACHE_TAGS`):**
   - Changes to `sgroup` / `memberships` / `group_tier` must verify `GET /api/groups` (`groups:catalogue`) reflects updates immediately.
   - Changes to `base_points` / `group_points` / `eligibility` / `phases` must verify `leaderboard:*` and `phases:current` are invalidated.
3. **Phase Finalization & 5-Phase Rank Review:**
   - Changes to `phase.service.js`, `phase.finalization.js`, `eligibility.service.js`, or `membership.service.js` must verify `completePhaseWithEvaluation` completes idempotently and updates `group_rank` on every 5th phase.
4. **Socket.IO Room Sync:**
   - Changes to `memberships` or `team_membership` must call `syncStudentRooms(studentId)` so students immediately receive/stop receiving `group:*` and `team:*` broadcasts.
5. **Schema & Migration Parity:**
   - Verify both `npm run migrate` and `npm run schema:apply` succeed without SQL errors, and `npm run seed:verify` passes.
6. **Dark Mode & Mobile Cards:**
   - Frontend changes must be checked in both Light and Dark themes (`[data-theme="dark"]`) and both `< 1024px` mobile cards and `>= 1024px` desktop tables.
