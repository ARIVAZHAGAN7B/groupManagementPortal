# API Standards

> **Source of Truth:** [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js), [server/utils/pagination.js](file:///home/arivu/groupManagementPortal/server/utils/pagination.js), [server/middlewares/rateLimit.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/rateLimit.middleware.js), [client/src/lib/api.ts](file:///home/arivu/groupManagementPortal/client/src/lib/api.ts).

---

## 1. Transport, Base Paths & Serialization [Verified]

- **Base Prefix:** All API routes are mounted under `/api/*` in `server/app.js` (plus static `/uploads` for OD proof files).
- **Content-Type:** `application/json` (`express.json({ limit: "10mb" })`). File proofs for On-Duty are sent as base64 strings inside JSON payloads (`payload.proof`), not `multipart/form-data`.
- **Naming Style:** REST paths use `kebab-case` (`/api/join-requests`, `/api/on-duty`, `/api/audit-logs`). JSON request/response payloads and SQL columns predominantly use `snake_case` (`group_id`, `student_id`, `phase_id`), with `camelCase` used in auth/profile/support endpoints (`userId`, `sessionExpiresAt`, `ticketId`).
- **Credentials & CORS:** `cors(getCorsConfig())` enables `credentials: true` for origins listed in `CORS_ALLOWED_ORIGINS` and `FRONTEND_ORIGIN`. Frontend Axios client (`client/src/lib/api.ts`) always passes `withCredentials: true`.

---

## 2. Pagination Convention [Verified]

Standardized via [server/utils/pagination.js](file:///home/arivu/groupManagementPortal/server/utils/pagination.js) (used in `audit`, `activityPointsWrite`, `support/tickets`, `eligibility/admin/student-overview`, etc.):

- **Query Params:** `?page=1&limit=30` (or `paginate=true`; `maxLimit = 200` in `pagination.js`).
- **Response Envelope (`buildPaginatedResponse`):**
  ```json
  {
    "items": [],
    "total": 120,
    "page": 1,
    "limit": 30,
    "total_pages": 4,
    "has_next_page": true,
    "has_previous_page": false
  }
  ```
- **Inconsistency Note:** Many older list endpoints (`GET /api/groups`, `GET /api/membership/`, `GET /api/events`, `GET /api/teams`) return raw JSON arrays `[]` or domain-keyed objects without pagination. New list endpoints MUST support `parsePaginationQuery` / `buildPaginatedResponse`.

---

## 3. Rate Limiting Tiers [Verified]

Global safety net `rateLimiters.globalApi` applies to `/api/*` (`300 req / 60s` per user or IP). Specialized presets in [rateLimit.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/rateLimit.middleware.js):

| Tier / Limiter | Window | Max | Keying | Mounted On |
| --- | --- | --- | --- | --- |
| `authLoginIp` | 15 min | 40 | `ip` | `POST /api/auth/login` |
| `authLoginAccount` | 15 min | 10 | `ip + email` | `POST /api/auth/login` |
| `authDemoAccounts` | 60 sec | 30 | `ip` | `GET /api/auth/demo-accounts` |
| `supportChat` | 60 sec | 15 | `userId \|\| ip` | `POST /api/support/chat` |
| `supportSuggestions` | 60 sec | 30 | `userId \|\| ip` | `GET /api/support/suggestions` |
| `onDutyUpload` | 15 min | 10 | `userId \|\| ip` | `POST /api/on-duty/team/:teamId/apply` |
| `registerUser` | 60 sec | 20 | `userId \|\| ip` | `POST /api/register/{student,admin}` |
| `registerSeedBulk` | 15 min | 5 | `userId \|\| ip` | `POST /api/register/seed` |
| `heavyEvaluation` | 60 sec | 5 | `userId \|\| ip` | `POST /api/eligibility/phases/:phase_id/evaluate` |
| `tierApply` | 60 sec | 20 | `userId \|\| ip` | `POST /api/{group-tier-change,team-change-tier}/phases/:phase_id/groups/:group_id/apply` |
| `adminHeavyRead` | 60 sec | 60 | `userId \|\| ip` | `GET` leaderboards, student-overview, audit-logs, system-metrics, activity-points-write, tier previews |
| `writeAction` | 60 sec | 25 | `userId \|\| ip` | Student/Captain/Admin high-impact write routes (note: some admin PUT/POST routes omit it) |
| `globalApi` | 60 sec | 300 | `userId \|\| ip` | All `/api/*` |

Responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and `Retry-After` (on `429`).

---

## 4. OpenAPI / Swagger Status [Verified]

- **Not supported today:** No `swagger-jsdoc`, `swagger-ui-express`, or OpenAPI `.yaml`/`.json` spec exists in the repository.
- `[Proposed]` If OpenAPI generation is introduced later, document schemas in `04-api/api-contracts.md` first and generate specs from Joi schemas.
