# Architecture Decisions Log

Records verified architectural choices already embedded in the codebase alongside open decisions marked `[NEEDS DEVELOPER DECISION]`.

---

## ADR-001: Modular Monolith with Multi-Worker Node Cluster [Verified]
- **Context:** Single repository with `client/` and `server/`, serving mixed CPU-bound (`bcrypt`) and I/O-bound MySQL/Socket.IO workloads.
- **Implementation:** Feature-organized `server/modules/*` running behind `server/cluster.js` (up to 8 workers) with `UV_THREADPOOL_SIZE` scaled to `min(128, max(4, cpuCount * 2))`, and Cluster Worker 1 designated for `phaseEndScheduler` and `phaseFinalization.cron`.
- **Consequences:** Simple deployment and shared module code; requires Redis (`REDIS_URL`) for cross-worker cache/rate-limit/Socket.IO consistency.

## ADR-002: Dual-Backend Caching & Rate Limiting (Redis-First with In-Memory Fallback) [Verified]
- **Context:** Local development and single-instance deployments may not run Redis, while clustered production needs shared state.
- **Implementation:** `server/utils/cacheService.js`, `server/middlewares/rateLimit.middleware.js`, and `server/realtime/socket.js` automatically use Redis when `REDIS_URL` is configured and fall back to in-memory `Map`/adapter without crashing when Redis is absent.
- **Consequence / Debt:** Module-local caches in `systemConfig.service.js`, `phase.service.js`, and `realtime.repository.js` bypass `cacheService` and are not synchronized across cluster workers.

## ADR-003: Cookie-Based HTTP-Only JWT Authentication [Verified]
- **Context:** Browser SPA needs XSS-resistant session persistence across REST and Socket.IO.
- **Implementation:** `POST /api/auth/login` sets an `httpOnly` `token` cookie (`server/config/runtime.js`); Socket.IO handshake parses `req.headers.cookie` (`server/realtime/socket.js`); Axios sends `withCredentials: true`.
- **Consequence / Debt:** Cross-origin deployments requiring `COOKIE_SAME_SITE=none` have no CSRF token protection (`[NEEDS DEVELOPER DECISION]`).

## ADR-004: Base64-over-JSON Proof Uploads on Local Disk [Verified]
- **Context:** On-Duty (OD) requests require PDF/image proof attachments without introducing `multer`.
- **Implementation:** `onDuty.service.js` decodes `payload.proof.content_base64` (up to 5 MB, JSON body limit 10 MB in `app.js`) to `server/uploads/on-duty-proofs/`, served statically at `/uploads`.
- **Consequence / Debt:** Local disk does not share across multi-host deployments, `/uploads` is unauthenticated, and MIME validation trusts client metadata.

## ADR-005: Raw `mysql2` Parameterized Queries + Knex Migrations (Dual DDL Path) [Verified]
- **Context:** Queries rely heavily on complex multi-join aggregations and MySQL `FOR UPDATE` locking, while schema evolution uses SQL files and Knex migrations.
- **Implementation:** Repositories execute raw parameterized SQL via `mysql2/promise`; `server.js` runs Knex `migrate.latest()` on startup.
- **Critical Gap:** `20260401000000_initial_schema.js` omits 4 `.schema.sql` modules (`hub`, `eventTeamInvitation`, `onDuty`, `activityPointsWrite`) and `20260401000001_performance_indexes.js` omits 5 indexes present in `applyPerformanceIndexes.js`.
- **Decision Needed `[NEEDS DEVELOPER DECISION]`:** Consolidate all schemas and indexes into Knex migrations and deprecate `applySchema.js` / `applyPerformanceIndexes.js`, or keep SQL files as canonical.

## ADR-006: Tailwind CSS v4 with Legacy Hex Remapping (`App.css`) [Verified]
- **Context:** UI migrated from legacy blue (`#1754cf` / `#0f6cbd`) and light-only components to a purple (`#7148e7` `brand-600`) light/dark theme without refactoring every older component.
- **Implementation:** `client/src/App.css` maps `--color-blue/indigo/sky/...` to `--brand-*` and overrides legacy hex/light classes via `!important` attribute selectors under `:root[data-theme="dark"]`. `@mui/material` is unused; only `@mui/icons-material` is used.
- **Decision Needed `[NEEDS DEVELOPER DECISION]`:** Schedule incremental removal of `!important` overrides in `App.css` by adding explicit `dark:` and `brand-*` classes to legacy components, and remove unused `@mui/material` / `@emotion/*` packages.

## ADR-007: AI Support with Deterministic Database Fallback [Verified]
- **Context:** Support chat must remain functional even without `GEMINI_API_KEY` or during Gemini API outages.
- **Implementation:** `support.service.js` runs `@google/genai` (`gemini-3.5-flash` -> `gemini-3.5-flash-lite`, 10s timeout, structured JSON schema) and falls back to `generateDeterministicResponse` + `classifyDeterministicTriage`, with `< 0.65` confidence escalation guardrails and 24h ticket deduplication.

## ADR-008: Unified `STUDENT` Role vs `CAPTAIN` Account Role `[NEEDS DEVELOPER DECISION]`
- **Context:** Registered/seeded students hold `users.role = 'STUDENT'` and earn captaincy via `memberships.role = 'CAPTAIN'`, yet several routes check `authorize('CAPTAIN', ...)` without `'STUDENT'` and `auth.controller.js` / `support.service.js` branch on `users.role === 'CAPTAIN'` vs `'STUDENT'`.
- **Decision Needed:** Clarify whether `users.role` is strictly `STUDENT | ADMIN | SYSTEM_ADMIN` (with contextual captaincy in membership tables) and align all route guards, `getProfiles.js`, and `support.service.js`.
