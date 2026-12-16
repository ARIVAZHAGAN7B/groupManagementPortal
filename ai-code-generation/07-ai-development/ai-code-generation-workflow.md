# AI Code Generation Workflow

Every developer and AI coding agent MUST follow this 15-step workflow when modifying `groupManagementPortal`.

---

## Mandatory 15-Step Execution Loop

1. **Understand the Requirement:** Restate the goal, target persona (`STUDENT`, `CAPTAIN`, `ADMIN`, `SYSTEM_ADMIN`), acceptance criteria, and edge cases.
2. **Read Relevant Project Documentation:** Read [AI_INSTRUCTIONS.md](../AI_INSTRUCTIONS.md), [README.md](../README.md), and the relevant specs in `01-product/`, `02-architecture/`, `03-database/`, `04-api/`, `05-ui-ux/`, and `06-engineering-standards/`.
3. **Inspect Existing Source Code:** Locate and read the actual files you will touch (`server/modules/<domain>/`, `client/src/service/`, `client/src/{admin,students,shared}/`). Never generate code from memory or assumptions.
4. **Identify Reusable Implementations:** Check existing services (`systemConfigService`, `auditService`, `cacheService`, `pagination.js`), frontend hooks (`useRealtimeEvents`, `useClientPagination`, `useDebouncedValue`), RTK Query endpoints (`sharedApi.js`), and UI primitives (`Card`, `StatusBadge`, `TabsNav`, `AdminWorkspaceHero`, `AdminFilterBar`, `AdminFormModal`, `AdminPaginationBar`).
5. **Analyze Affected Modules & Dependencies:** Trace database tables, cache keys (`groups:`, `phases:`, `leaderboard:`), Socket.IO events (`REALTIME_EVENTS`), audit actions, and cross-module callers (see [module-responsibilities.md](../02-architecture/module-responsibilities.md)).
6. **Propose an Implementation Plan:** Output the Pre-Implementation Checklist (files to modify/create, DB/API/UI impact, risks, test plan).
7. **Identify Potential Breaking Changes:** Flag changes to API request/response keys, cookie/auth behavior, SQL columns/constraints, or shared UI component props.
8. **Wait for Approval on High-Impact Architectural Changes:** Stop and request developer confirmation before changing DB schemas, auth/RBAC rules, cluster/job behavior, adding npm dependencies, or resolving any `[NEEDS DEVELOPER DECISION]` item.
9. **Implement in Small, Controlled Changes:** Keep diffs scoped strictly to the task. Do not refactor unrelated modules or silently alter existing functionality.
10. **Generate or Update Tests:** Add/update Jest/Supertest suites in `server/__tests__/` for backend changes (and manual verification steps for frontend changes until a client test runner is adopted).
11. **Run Linting & Type Checks:** Run `npm --prefix client run lint` (and inspect any `.ts`/`.tsx` files manually since ESLint currently excludes them).
12. **Run Relevant Unit & Integration Tests:** Run `npm --prefix server test` and observe actual passing output.
13. **Run Production Build:** Run `npm --prefix client run build` to verify Vite bundling succeeds.
14. **Review the Final Diff:** Verify no unused imports, duplicate logic, hardcoded secrets, missing cache invalidations, or unintended file edits exist.
15. **Update Documentation When Necessary:** Update `ai-code-generation/` (`api-contracts.md`, `schema-reference.md`, `component-guidelines.md`, `technical-debt.md`) when adding endpoints, tables, UI primitives, or resolving debt.
