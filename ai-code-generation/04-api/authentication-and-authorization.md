# Authentication & Authorization Standards

> **Source of Truth:** [auth.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/auth.middleware.js), [role.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/role.middleware.js), [utils/jwt.js](file:///home/arivu/groupManagementPortal/server/utils/jwt.js), [config/runtime.js](file:///home/arivu/groupManagementPortal/server/config/runtime.js), [realtime/socket.js](file:///home/arivu/groupManagementPortal/server/realtime/socket.js).

---

## 1. JWT & Cookie Authentication Mechanism [Verified]

1. **Token Issuance (`createAuthSession` in `server/utils/jwt.js`):**
   - Payload: `{ userId: user.user_id, role: user.role, name: user.name }`.
   - Algorithm: HS256 signed with `env.jwtSecret` and expiry `env.jwtExpiresIn` (e.g., `1d`).
   - Session expiry calculation (`getSessionExpiresAt`): takes `min(iat + jwtExpiresInMs, exp)`.
2. **Cookie Attributes (`getCookieOptions` in `server/config/runtime.js`):**
   - Cookie name: `token`.
   - `httpOnly: true` (never readable by frontend JS).
   - `secure: env.cookieSecure` (must be `true` on HTTPS production, `false` on `http://localhost`).
   - `sameSite: env.cookieSameSite` (`lax` | `strict` | `none`).
   - `path: "/"`, optional `domain: env.cookieDomain`, `maxAge: SESSION_DURATION_MS`.
3. **HTTP Request Verification (`authenticate`):**
   - Reads `req.cookies.token`.
   - Missing cookie -> `401 { message: "Not authenticated" }`.
   - Invalid signature or `isSessionExpired(decoded)` -> `403 { message: "Invalid or expired token" }`.
   - Populates `req.user = decoded`.
4. **Socket.IO Verification (`authenticateSocket` in `server/realtime/socket.js`):**
   - Parses `socket.handshake.headers.cookie`, extracts `token`, verifies JWT & session expiry, and assigns `socket.data.user = decoded`.

---

## 2. Role-Based Access Control (RBAC) [Verified]

- **Middleware (`authorize(...allowedRoles)`):** Checks `allowedRoles.includes(req.user.role)`, returning `403 { message: "Access denied" }` on mismatch.
- **Contextual Ownership Checks (Service Layer):**
  - Group Captain actions verify an `ACTIVE` `CAPTAIN` row in `memberships` for the target `group_id`.
  - Event Team Captain / Vice-Captain actions verify an `ACTIVE` row in `team_membership` for the target `team_id`.
  - Admin actions in `joinRequest`, `leadershipRequest`, `groupTierRequest`, `teamChangeTier`, and `membership` resolve `admin_id` from `admins` (several lazily auto-insert a missing `admins` row if the `users` row has `ADMIN`/`SYSTEM_ADMIN`).

---

## 3. Mandatory Auth Rules for New Endpoints [Verified + Proposed]

1. Always attach `authenticate` unless the endpoint is explicitly public (login/demo accounts).
2. Always attach `authorize(...)` with explicit roles. Never leave an admin or student-specific route with `authenticate` alone (currently missing on `/api/join-requests/{my,student-id,admin-id}`).
3. For student-captain features, include `"STUDENT"` in `authorize(...)` alongside `"CAPTAIN"` (until `[NEEDS DEVELOPER DECISION]` settles `users.role`) and enforce contextual captaincy inside the service layer.
4. Never trust client-supplied `userId`, `studentId`, or `adminId` in request bodies/queries when acting as the authenticated user — derive them from `req.user.userId`!
5. Scope `GET` endpoints to avoid leaking PII across students/groups/teams (verify ownership or omit `email`/sensitive fields for non-admins).
