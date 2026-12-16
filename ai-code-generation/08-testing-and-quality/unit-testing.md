# Unit Testing Standards

> **Source of Truth:** `server/__tests__/cacheService.test.js`, `leaderboardCacheInvalidation.test.js`, `rateLimit.test.js`, `supportService.test.js`, `supportTriage.test.js`.

---

## 1. Established Backend Unit Testing Patterns [Verified]

1. **Test Location & Naming:** `server/__tests__/<subject>.test.js`.
2. **Environment Isolation:** Set required env vars (`NODE_ENV`, `JWT_SECRET`, `PHASE_FINALIZER_CRON_ENABLED="false"`, `REDIS_URL=""`, `GEMINI_API_KEY=""`) before requiring `app.js` or `env.js` (remember `server/config/env.js` validates all required variables at import time!).
3. **Mocking Strategy:**
   - Mock `../config/db` (`query`, `execute`, `getConnection`, `getPoolMetrics`, `end`) for isolated service tests.
   - Mock external SDKs (`@google/genai` in `supportService.test.js`).
   - Use `jest.spyOn` on repositories, `cacheService.delPrefix`, and `db.getConnection` (with mock `{ beginTransaction, query, commit, rollback, release }`) as shown in [leaderboardCacheInvalidation.test.js](file:///home/arivu/groupManagementPortal/server/__tests__/leaderboardCacheInvalidation.test.js).
   - Reset `clearMemoryBuckets()` and `jest.clearAllMocks()` in `beforeEach`.
4. **Execution:** Run `cd server && npm test` (`jest --runInBand` avoids cross-suite env/rate-limit port/memory interference).

---

## 2. Frontend Unit Testing Status `[Proposed]` `[NEEDS DEVELOPER DECISION]`

- Currently **no unit test framework** (`vitest`, `@testing-library/react`) is installed in `client/package.json`.
- Pure helper modules ideal for unit testing once Vitest is added: `adminDashboard.analytics.js`, `onDuty.utils.js`, `requestCenter.utils.js`, `teamPage.utils.js`, `PhaseConfigurationUtils.js`, `leadershipRoles.js`, and `lib/api.ts` cache TTL/tag invalidation.
