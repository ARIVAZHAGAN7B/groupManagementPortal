# Integration Testing Standards (API & Database)

> **Source of Truth:** `server/__tests__/api.test.js`, `rateLimit.api.test.js`, `supportTriage.test.js`, `server/scripts/verifySeededData.js`.

---

## 1. Express / Supertest API Integration Pattern [Verified]

Implemented in [api.test.js](file:///home/arivu/groupManagementPortal/server/__tests__/api.test.js), [rateLimit.api.test.js](file:///home/arivu/groupManagementPortal/server/__tests__/rateLimit.api.test.js), and [supportTriage.test.js](file:///home/arivu/groupManagementPortal/server/__tests__/supportTriage.test.js):

1. Import the real Express `app` (`require("../app")`) with `../config/db` mocked so middleware order, `cookieParser`, `authenticate`, `authorize`, `rateLimiters`, Joi validation, controllers, and the 404/error handler all execute together.
2. Sign real JWT cookies with `createAuthSession(...)` from `server/utils/jwt.js` and pass `.set("Cookie", [`token=${token}`])` via Supertest.
3. Assert exact HTTP status codes (`401`, `403`, `400`, `429`, `200`, `201`), rate-limit headers (`x-ratelimit-limit`, `retry-after`), and response payload shapes.

---

## 2. Real Database & Migration Verification [Verified + Proposed]

Because Jest tests mock `db`, SQL syntax, foreign keys, `FOR UPDATE` locking, and migrations are currently verified manually against MySQL 8:

```bash
cd server
npm run migrate:status
npm run migrate
npm run schema:apply      # Required today for 6 tables omitted from initial Knex migration
npm run indexes:apply     # Required today for 5 indexes omitted from Knex index migration
npm run seed
npm run seed:verify
```

- `[Proposed]` Add a dedicated MySQL-backed integration test script or CI service container (`mysql:8.0`) so repository SQL queries (like `eligibility.repository.js` leaderboard queries) cannot regress silently with `Unknown column` errors.
