# Central AI Coding Instructions (`groupManagementPortal`)

> **STOP AND READ THIS ENTIRE FILE BEFORE GENERATING OR EDITING ANY CODE.**
> This document is the mandatory entry point for all AI coding agents working on **GM Portal (Group Management Portal)**.

---

## 1. Mandatory Pre-Coding Reading Sequence

Before proposing or writing code, you MUST read:

1. [README.md](./README.md) inside `ai-code-generation/` (index, task-based reading map, conflict resolution rules).
2. **Relevant Product Requirements** in [01-product/](./01-product/) (`product-overview.md`, `functional-requirements.md`, `business-rules.md`, `user-roles-and-permissions.md`).
3. **Architecture Documents** in [02-architecture/](./02-architecture/) (`current-system-architecture.md`, `frontend-architecture.md`, `backend-architecture.md`, `module-responsibilities.md`, `data-flow.md`).
4. **Relevant API & Database Specifications** in [04-api/](./04-api/) (`api-contracts.md`, `authentication-and-authorization.md`, `validation-standards.md`, `error-handling.md`) and [03-database/](./03-database/) (`schema-reference.md`, `relationships-and-constraints.md`, `indexing-and-query-guidelines.md`, `migration-guidelines.md`).
5. **UI/UX & Engineering Guidelines** in [05-ui-ux/](./05-ui-ux/) (`design-system.md`, `design-tokens.md`, `component-guidelines.md`, `page-layout-standards.md`, `interaction-patterns.md`) and [06-engineering-standards/](./06-engineering-standards/) (`coding-standards.md`, `security-guidelines.md`, `performance-guidelines.md`).
6. **Actual Existing Source Code** for the target feature (`server/modules/<domain>/`, `client/src/service/`, `client/src/{admin,students,shared}/`) **before** generating any new code.

---

## 2. Core Implementation Directives

7. **Reuse existing implementations wherever possible:**
   - Backend: `server/utils/cacheService.js`, `server/utils/pagination.js`, `server/middlewares/auth.middleware.js`, `role.middleware.js`, `rateLimit.middleware.js`, `systemConfig.service.js`, `audit.service.js`, `realtime/events.js`.
   - Frontend: `client/src/lib/api.ts` (`cachedGet`, `postWithInvalidation`, `putWithInvalidation`, `deleteWithInvalidation`), `client/src/store/api/sharedApi.js`, `client/src/hooks/` (`useRealtimeEvents`, `useClientPagination`, `useDebouncedValue`, `useDebouncedCallback`), `client/src/shared/components/ui/*` (`Card`, `StatusBadge`, `TabsNav`), `client/src/admin/components/ui/*` (`AdminWorkspaceHero`, `AdminFilterBar`, `AdminFormModal`, `AdminPaginationBar`, `AdminMobileCardList`).
8. **Avoid introducing duplicate business logic:** Never reimplement policy lookups, eligibility formulas, target computation, or duplicate UI tables/cards when parameterized reuse applies (follow `TeamManagement` `scope` pattern).
9. **Maintain compatibility with existing features:** Preserve existing `/api/*` routes, route aliases (`/api/event-groups`, `/api/event-group-join-requests`, `/api/group-tier-change`), and existing response keys (`message` vs `error` on existing endpoints).
10. **Avoid unnecessary architectural changes:** Work within the existing Express 5 modular monolith (`routes -> validation -> controller -> service -> repository`) and React 19 + Tailwind v4 + RTK Query frontend.
11. **Follow established conventions:** CommonJS in `server/`, ESM `.jsx`/`.js` in `client/`, parameterized `?` SQL in `*.repository.js`, `brand-*` + explicit `dark:` classes in UI.
12. **Implement appropriate tests:** Add/update Jest + Supertest suites in `server/__tests__/` for backend changes.
13. **Validate all modifications:** Run `npm --prefix server test`, `npm --prefix client run lint`, and `npm --prefix client run build` after your final edit.
14. **Update relevant documentation:** Keep `ai-code-generation/` synchronized (`api-contracts.md`, `schema-reference.md`, `component-guidelines.md`, `technical-debt.md`) when contracts, schemas, or UI primitives change.

---

## 3. Mandatory AI Behavior (Strict Red Lines)

- **Do NOT assume undocumented behavior.** Inspect the actual code first; mark unresolved items `[NEEDS DEVELOPER DECISION]`.
- **Do NOT invent business rules.** Refer to [01-product/business-rules.md](./01-product/business-rules.md).
- **Do NOT guess API contracts.** Verify exact routes, methods, params, and payloads in [04-api/api-contracts.md](./04-api/api-contracts.md) and `server/modules/*/*.routes.js`.
- **Do NOT create duplicate components.** Always check [05-ui-ux/component-guidelines.md](./05-ui-ux/component-guidelines.md) first; do NOT import `@mui/material` (only `@mui/icons-material` is used); do NOT write `#1754cf`/`#0f6cbd` legacy hexes.
- **Do NOT introduce unnecessary dependencies.** Reuse existing packages (`joi`, `bcrypt`, `jsonwebtoken`, `mysql2`, `redis`, `socket.io`, `@google/genai`, Tailwind v4, `@reduxjs/toolkit`, `axios`).
- **Do NOT change database schemas without migrations.** Add a new Knex migration in `server/migrations/` AND keep `.schema.sql` files updated. Never edit historical migrations.
- **Do NOT modify unrelated files.** Keep changes strictly scoped to the approved task.
- **Do NOT remove existing functionality without explicit approval.**
- **Do NOT disable tests or weaken validation/lint rules to make builds pass.**
- **Do NOT claim tests, lint, or builds passed unless they were actually executed after your final edit and observed passing.**
- **Do NOT claim code is optimized without evidence** (query plans / `EXPLAIN` / benchmarks).
- **Do NOT hardcode secrets or environment-specific values** (`JWT_SECRET`, `DB_PASSWORD`, `GEMINI_API_KEY`, hostnames).
- **Do NOT silently resolve `[NEEDS DEVELOPER DECISION]` items** — ask the developer first.

---

## 4. Known Repository Traps to Watch Out For [Verified]

- **Role Trap:** Registered/seeded students have `users.role = "STUDENT"` even when they are `CAPTAIN` in `memberships` or `team_membership`. Never restrict a student-captain endpoint to `authorize("CAPTAIN")` without `"STUDENT"`, and never assume `req.user.role === "CAPTAIN"` unless confirmed.
- **Migration Trap:** `20260401000000_initial_schema.js` omits 4 `.schema.sql` modules (`hub`, `eventTeamInvitation`, `onDuty`, `activityPointsWrite`) and `20260401000001_performance_indexes.js` omits 5 indexes. Always verify DB scripts (`schema:apply` + `indexes:apply` vs `migrate`).
- **TypeScript Lint Blind Spot:** `client/eslint.config.js` only lints `**/*.{js,jsx}` and `client/` has no `tsconfig.json`. Prefer `.jsx`/`.js` for new client files unless TS tooling is configured.
- **Cache Trap:** Mutating `sgroup`, `memberships`, `phases`, `base_points`, `group_points`, or `eligibility` MUST invalidate `cacheService.delPrefix("groups:")`, `"phases:"`, or `"leaderboard:"` AND trigger `realtime/events.js` + `CLIENT_CACHE_TAGS`.
- **Legacy Docs Trap:** Files in `docs/` (such as `OD-APPROVAL-MANAGEMENT-GUIDE.md`, `RENDER-DEPLOYMENT-GUIDE.md`, and `group-management-portal-project-report.md`) contain verified inaccuracies. Trust `ai-code-generation/` and actual source files first.

---

## 5. Required Output Before Implementation

Before writing or modifying any application code, produce this **Pre-Implementation Plan**:

1. **Understanding of the Requirement:** Concise restatement, target personas, and acceptance criteria.
2. **Relevant Existing Files:** Exact paths of backend & frontend files inspected.
3. **Existing Implementations to Reuse:** Services, middleware, hooks, RTK Query endpoints, and UI primitives being reused.
4. **Proposed Files to Create or Modify:** Exact file paths and concise summary of each change.
5. **Database Impact:** Tables/columns/indexes affected and whether a Knex migration is required.
6. **API Impact:** New/modified endpoints, auth/RBAC, validation, rate limiting, backward compatibility.
7. **UI Impact:** Pages/components affected, theme (`light`/`dark`), responsive (`desktop`/`mobile`), loading/empty/error states.
8. **Potential Regressions:** Affected caches, Socket.IO rooms, background jobs, or sibling modules.
9. **Testing Plan:** Exact Jest/Supertest cases, lint/build checks, and manual/DB verification steps.

*Wait for explicit developer approval if the plan involves schema changes, auth/RBAC changes, new dependencies, cross-module refactoring, or `[NEEDS DEVELOPER DECISION]` items.*

---

## 6. Required Output After Implementation

After completing edits and running verification commands, report:

1. **Files Created:** Exact clickable paths.
2. **Files Modified:** Exact clickable paths.
3. **Implementation Summary:** What was built and key decisions made.
4. **Tests Executed:** Exact commands run (`npm --prefix server test`, etc.).
5. **Test Results:** Exact observed pass/fail counts and any mocked/skipped scope.
6. **Build & Lint Results:** Exact observed results of `npm --prefix client run lint` and `npm --prefix client run build`.
7. **Potential Risks:** Remaining edge cases, concurrency notes, or unverified runtime areas.
8. **Documentation Updates:** Which `ai-code-generation/` docs were updated (or need updating).
9. **Remaining Limitations:** Any known gaps or follow-up tasks.
