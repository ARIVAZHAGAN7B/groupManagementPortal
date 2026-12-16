# Testing Strategy

> **Source of Truth:** [server/package.json](file:///home/arivu/groupManagementPortal/server/package.json), `server/__tests__/*`, [client/package.json](file:///home/arivu/groupManagementPortal/client/package.json), [.github/workflows/ci.yml](file:///home/arivu/groupManagementPortal/.github/workflows/ci.yml).

---

## 1. Current Testing Inventory [Verified]

| Layer | Framework / Tool | Existing Coverage | Verified Gaps |
| --- | --- | --- | --- |
| **Backend Unit & API Integration** | Jest `^30.5.2` + Supertest `^7.3.2` (`npm --prefix server test` -> `jest --runInBand`) | **7 suites** in `server/__tests__/`: `api.test.js`, `cacheService.test.js`, `leaderboardCacheInvalidation.test.js`, `rateLimit.test.js`, `rateLimit.api.test.js`, `supportService.test.js`, `supportTriage.test.js`. | All DB calls are mocked (`jest.mock("../config/db")`). **Zero tests** for `auth`, `register`, `group`, `membership`, `joinRequest`, `leadershipRequest`, `phase`, `eligibility` core evaluation, `event`, `team`, `hub`, `onDuty`, `systemConfig`, or `socket.js`. |
| **Database / SQL Integration** | Seed verifier (`npm --prefix server run seed:verify`) | 10 post-seed integrity checks in [verifySeededData.js](file:///home/arivu/groupManagementPortal/server/scripts/verifySeededData.js) | No automated MySQL test container in Jest or CI. |
| **Frontend Unit / Component** | *(None installed)* | 0 test files in `client/` | No `vitest` / `@testing-library/react` setup; only `npm run lint` and `npm run build` run in CI. |
| **End-to-End (E2E)** | *(None installed)* | 0 E2E suites | No Playwright or Cypress setup. |
| **Load / Performance** | `k6` (`load-test.js`) + Node (`quickBench.js`) | `load-test.js` (500 RPS target), `quickBench.js` | Manual execution only; not wired to CI. |

---

## 2. Required Test Matrix by Change Type [Verified + Proposed]

| Change Type | Mandatory Today (CI / Local) | Required Additions for New Code `[Proposed]` |
| --- | --- | --- |
| **Backend service / business logic** | `npm --prefix server test` | Add unit tests in `server/__tests__/` covering happy path, validation/boundary failures, and cache invalidation. |
| **New or modified API route** | `npm --prefix server test` | Add Supertest assertions covering `401` unauthenticated, `403` wrong role, `400` invalid Joi input, `200/201` happy path, and rate limiting. |
| **Database schema / repository SQL** | `npm --prefix server run migrate` & `seed:verify` (manual with local MySQL) | Verify migration up/down, `EXPLAIN` plan, and constraints against local MySQL 8. |
| **Frontend UI / service / store** | `npm --prefix client run lint && npm --prefix client run build` | Verify light & dark modes, desktop & mobile (`< lg`) layouts, loading/error/empty states, and RBAC route behavior manually (until Vitest/Playwright added). |
| **Security-sensitive change** | `npm --prefix server test` | Test unauthorized role rejection, IDOR/ownership enforcement, rate limits, and input size/MIME bounds. |
