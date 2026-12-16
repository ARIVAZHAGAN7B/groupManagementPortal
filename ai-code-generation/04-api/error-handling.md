# API Error Handling Standards

> **Source of Truth:** [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js), module controllers (`*.controller.js`), and [client/src/store/api/sharedApi.js](file:///home/arivu/groupManagementPortal/client/src/store/api/sharedApi.js).

---

## 1. Current Response Formats & Inconsistencies [Verified]

There are **two error payload shapes** in existing controllers:
1. `{ message: "..." }` — used by `auth`, `register`, `auth.middleware`, `role.middleware`, `rateLimit.middleware` (`{ success: false, message }`), `app.js` global handler (`{ success: false, message }`), `membership`, `joinRequest`, `leadershipRequest`, `groupTierRequest`, `eligibility`, `groupPoint`, `eventJoinRequest`, `eventTeamInvitation`, `teamTarget`, `activityPointsWrite`, `support` (also includes `error: error.message` on `500`).
2. `{ error: "..." }` — used by `group` (except `switchGroup` & `getGroup` 404), `phase`, `event`, `team`, `hub`, `section`, `onDuty`, `audit`, `systemConfig`, `systemMetrics`, `teamChangeTier`, `groupTierChange`.

Because of this split, frontend helpers ([sharedApi.js](file:///home/arivu/groupManagementPortal/client/src/store/api/sharedApi.js)) always extract errors via:
`error?.response?.data?.message || error?.response?.data?.error || error?.message || fallbackMessage`.

---

## 2. Standard HTTP Status Codes [Verified + Proposed]

| Status Code | Meaning | Required Usage |
| --- | --- | --- |
| `200 OK` | Success (read, update, delete, decision) | Standard JSON payload |
| `201 Created` | Resource or request created | `POST` creation endpoints (`register`, `groups`, `join-requests/apply`, `eligibility/base-points`, `on-duty/team/:teamId/apply`, etc.) |
| `400 Bad Request` | Validation error, business rule violation, malformed ID | Joi validation failures, duplicate codes, invalid state transitions |
| `401 Unauthorized` | Missing authentication cookie | `authenticate` middleware (`{ message: "Not authenticated" }`) |
| `403 Forbidden` | Invalid/expired JWT or insufficient role/policy | `authenticate` (`"Invalid or expired token"`), `authorize` (`"Access denied"`), or policy gate (`allow_student_group_creation=false`) |
| `404 Not Found` | Unmatched route or missing entity | `app.js` 404 handler; controllers when target entity ID does not exist |
| `429 Too Many Requests` | Rate limit exceeded | `rateLimit.middleware.js` (`{ success: false, message }` + `Retry-After`) |
| `500 Internal Server Error` | Unexpected server/DB exception | Handled by global error middleware in `app.js`; **never leak `err.message` or `err.stack` in production** (`NODE_ENV=production`) |

---

## 3. Rules for Error Handling in New & Modified Code [Verified + Proposed]

1. **Preserve existing response key (`message` vs `error`) on existing endpoints** so current frontend pages do not break, while **standardizing new endpoints on `{ success: false, message }`** (matching `app.js` and `rateLimit.middleware.js`).
2. **Never swallow or return `200` on missing resource IDs during `PUT`/`DELETE`** (observed bug in `group.service.js` `deleteGroup`/`freezeGroup` and `phase.service.js` `setPhaseTargets`).
3. **Map "not found" errors to `404` and domain rule violations to `400`/`409`** instead of returning `500` for validation errors (observed in `phase.controller.js` `setPhaseTargets` and `isChangeDay`).
4. **Never pass raw DB error messages (`error.message`) to `500` responses in production** (fix pattern seen in `support.controller.js:21`).
5. **Global Middleware:** Express 5 automatically forwards rejected `async` route/controller promises to the centralized `(err, req, res, next)` handler in [server/app.js#L94-L122](file:///home/arivu/groupManagementPortal/server/app.js#L94-L122). Prefer attaching `err.status` (e.g., `400`, `403`, `404`, `409`) or calling `next(err)` for unexpected errors.
