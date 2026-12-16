# Error and Logging Standards

> **Source of Truth:** [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js), [server/server.js](file:///home/arivu/groupManagementPortal/server/server.js), [server/modules/audit/audit.service.js](file:///home/arivu/groupManagementPortal/server/modules/audit/audit.service.js).

---

## 1. Backend Logging Landscape [Verified]

- **Current Logger:** Native `console.log`, `console.warn`, `console.error` with bracketed subsystem prefixes (e.g., `[Cluster Primary]`, `[Cache]`, `[RateLimit:<name>]`, `[realtime]`, `[phase-end-scheduler:<trigger>]`, `[Unhandled Error]`).
- **No external logging library (`winston`/`pino`) is currently installed.**
- **Audit Logging (`audit_logs`):** Business-critical mutations (group CRUD/activate/freeze/switch, membership join/leave/role/rank, join/leadership/tier requests, base/group points, phase create/targets/settings, system config/holidays) log via `auditService.logActionSafe(...)`.
  - `logActionSafe` captures `req` IP (`x-forwarded-for` first hop or `req.ip`), `actorUser`, `action`, `entityType`, `entityId`, `reasonCode`, `details_json`, and emits `realtime:audit` to admins without failing the main request if audit insert errors.

---

## 2. Rules for Error Handling & Logging [Verified + Proposed]

1. **Never log secrets, JWTs, cookies, or raw passwords.** *(Note: `auth.routes.js:14` currently executes `console.log("Authenticated user:", req.user)` on every `GET /api/auth/me` — avoid adding debug logs like this in new routes.)*
2. **Always prefix operational logs** with `[ModuleName]` or `[JobName]` so multi-worker logs (`cluster.js`) remain searchable.
3. **Never leak stack traces or internal SQL/driver errors to clients in production:**
   - Let unexpected `500` errors propagate to `server/app.js` global error middleware (which hides `stack`/`details` and returns `"Internal server error"` when `NODE_ENV === "production"`).
   - Do not return `error: error.message` on `500` responses (fix pattern seen in `support.controller.js:21`).
4. **Always use `auditService.logActionSafe`** for admin overrides, role/tier/membership state changes, policy edits, and phase configuration updates.
5. **Frontend Error Handling:**
   - Normalize Axios error messages via `err?.response?.data?.message || err?.response?.data?.error || err?.message || "Unexpected error"`.
   - Never use empty `catch {}` blocks for user-triggered mutations; surface inline error states. Only ignore expected fallback fetches (e.g., optional target prefill) intentionally.
6. **Process-Level Error Handlers (`server.js:1-7`):** Currently `uncaughtException` logs without exiting (`[NEEDS DEVELOPER DECISION]` on whether to exit and let `cluster.js` respawn cleanly).
