# Security Guidelines

Distinguishes **Verified** existing controls, **Verified Security Gaps** found during audit, and **Proposed** remediations.

---

## 1. Existing Security Controls [Verified]

| Control | Implementation | Location |
| --- | --- | --- |
| **HTTP-Only Cookie JWT** | `httpOnly: true`, configurable `secure` and `sameSite`, `isSessionExpired` double-checks `iat + duration` & `exp` | [runtime.js](file:///home/arivu/groupManagementPortal/server/config/runtime.js), [jwt.js](file:///home/arivu/groupManagementPortal/server/utils/jwt.js), [auth.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/auth.middleware.js) |
| **Password Hashing & Timing Protection** | `bcrypt` (10 rounds); `DUMMY_HASH` comparison when email does not exist | [auth.controller.js](file:///home/arivu/groupManagementPortal/server/controllers/auth.controller.js), [register.controller.js](file:///home/arivu/groupManagementPortal/server/controllers/register.controller.js) |
| **Parameterized SQL** | All `mysql2` queries use `?` placeholders; dynamic `IN (...)` builds `?` placeholder lists | `server/modules/*/*.repository.js` |
| **CORS Allowlist** | Strict origin check against `CORS_ALLOWED_ORIGINS` + `FRONTEND_ORIGIN`, `credentials: true` | [runtime.js](file:///home/arivu/groupManagementPortal/server/config/runtime.js) |
| **Rate Limiting** | 4-tier Redis Lua / in-memory limiters (`authLoginAccount` 10/15m, `authLoginIp` 40/15m, `supportChat` 15/m, `onDutyUpload` 10/15m, `globalApi` 300/m) + Nginx edge `limit_req` | [rateLimit.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/rateLimit.middleware.js), [nginx.conf](file:///home/arivu/groupManagementPortal/client/nginx.conf) |
| **Socket.IO Auth & Room Isolation** | Handshake JWT verification; server-computed rooms (`syncSocketRooms`) prevent arbitrary client room joins | [socket.js](file:///home/arivu/groupManagementPortal/server/realtime/socket.js) |
| **AI Prompt Injection Guard** | Gemini `systemInstruction` treats user query as untrusted data + enforces strict `TRIAGE_RESPONSE_SCHEMA` JSON | [support.service.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.service.js) |
| **Production Error Masking** | `app.js` hides stack traces & `500` details when `NODE_ENV=production` | [app.js](file:///home/arivu/groupManagementPortal/server/app.js) |

---

## 2. Verified Security Gaps in Current Codebase [Verified]

1. **Unauthenticated Static File Serving (`/uploads`):** [server/app.js#L45-L51](file:///home/arivu/groupManagementPortal/server/app.js#L45-L51) exposes `server/uploads/` publicly via `express.static`, allowing unauthenticated access to OD proof files by URL.
2. **Client-Trusted MIME Type on OD Uploads:** [onDuty.service.js#L145-L163](file:///home/arivu/groupManagementPortal/server/modules/onDuty/onDuty.service.js#L145-L163) validates `proof.mime_type` string without inspecting decoded buffer magic bytes (`%PDF`, JPEG/PNG/WEBP signatures).
3. **Missing CSRF Defense for `SameSite=None` Deployments:** Cross-origin deployments (e.g., Render static site + separate API domain using `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`) rely solely on CORS without CSRF tokens or `Origin`/`Referer` enforcement on state-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`).
4. **Overly Permissive Read & Registration Guards:**
   - `GET /api/teams/:id/memberships` exposes `student_email`, `department`, `year` to any authenticated `STUDENT`.
   - `GET /api/eligibility/base-points/:student_id`, `/phases/:phase_id/individual`, `/phases/:phase_id/group` allow any `CAPTAIN` without checking group ownership.
   - `GET /api/join-requests/{my,student-id,admin-id}` have `authenticate` without `authorize(...)`.
5. **URL Scheme Validation Gap (`event.service.js:14-28`):** `normalizeUrl` permits non-HTTP(S) schemes such as `javascript://...` if parseable by `new URL()`.
6. **Hardcoded Fallback Secret in Dev Benchmark (`quickBench.js:10`):** Falls back to `'mySuperSecretKey123'` if `.env` isn't loaded.
7. **Missing Password Strength & Role Validation on `/api/register/*`:** `register.routes.js` has no Joi schema validating password complexity or allowed `admin_role` values (`ADMIN` | `SYSTEM_ADMIN`).
8. **Missing Security Headers (`helmet`):** `server/app.js` and `client/nginx.conf` do not set `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Content-Security-Policy`, or `Strict-Transport-Security`.

---

## 3. Mandatory Security Rules for AI Code Generation [Verified + Proposed]

1. **Never hardcode secrets, JWT keys, API keys, or DB passwords** in source files or tests (read from `server/config/env.js`).
2. **Always authenticate AND authorize** every new endpoint (`authenticate`, `authorize(...)`) and verify resource ownership (student/captain/admin) inside the service layer.
3. **Never interpolate variables into SQL strings** — always use `?` parameterized bindings.
4. **Validate all external URLs** to allow `https:` and `http:` only (`["http:", "https:"].includes(url.protocol)`).
5. **Sanitize/escape any HTML or rich text:** Never use `dangerouslySetInnerHTML` in React (`RichMarkdownRenderer.jsx` parses safely into React JSX elements — keep that pattern).
6. **Rate-limit all new write, auth, upload, and AI/heavy-compute routes** using `rateLimiters.*` from `rateLimit.middleware.js`.
7. **Apply `[Proposed]` remediations only with developer sign-off (`[NEEDS DEVELOPER DECISION]`):** Protect `/uploads` behind an authenticated route, add magic-byte verification on uploads, and add `helmet` / CSRF origin verification.
