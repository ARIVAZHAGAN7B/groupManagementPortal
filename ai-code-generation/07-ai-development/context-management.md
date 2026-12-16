# Context Management for AI Agents

How developers and AI coding agents should load context efficiently without filling context windows or missing critical project invariants.

---

## 1. Minimum Context Bundle by Task Type

Load only what is required for the task:

| Task Type | Mandatory Docs to Load First | Source Files to Inspect |
| --- | --- | --- |
| **Always (Every Task)** | `ai-code-generation/AI_INSTRUCTIONS.md`, `ai-code-generation/README.md` | — |
| **New Backend Endpoint / Bugfix** | `04-api/api-standards.md`, `04-api/authentication-and-authorization.md`, `04-api/validation-standards.md`, `04-api/error-handling.md`, `06-engineering-standards/coding-standards.md` | `server/app.js`, target `server/modules/<domain>/*` |
| **Database Schema / Query Change** | `03-database/schema-reference.md`, `03-database/relationships-and-constraints.md`, `03-database/indexing-and-query-guidelines.md`, `03-database/migration-guidelines.md` | `server/migrations/*`, target `*.repository.js`, `*.schema.sql` |
| **Frontend Page / Component** | `05-ui-ux/design-system.md`, `05-ui-ux/design-tokens.md`, `05-ui-ux/component-guidelines.md`, `05-ui-ux/page-layout-standards.md`, `05-ui-ux/interaction-patterns.md` | `client/src/App.css`, `client/src/service/<domain>.api.js`, `shared/components/ui/*`, `admin/components/ui/*` |
| **Full-Stack Feature** | Relevant `01-product/*` + `02-architecture/data-flow.md` + Frontend & Backend bundles above | Both `server/modules/<domain>/` and `client/src/` counterparts |
| **Security / Performance Work** | `06-engineering-standards/security-guidelines.md`, `06-engineering-standards/performance-guidelines.md` | `middlewares/*`, `utils/cacheService.js`, `config/*`, `lib/api.ts` |

---

## 2. Context Hygiene Rules

1. **Read targeted line ranges, not whole 1,600-line files** (`eligibility.service.js` is 1,649 lines, `eligibility.repository.js` is 1,464 lines) — grep for function names first.
2. **Verify against code, not legacy `docs/`:** Several files in `docs/` (e.g., `OD-APPROVAL-MANAGEMENT-GUIDE.md`, `group-management-portal-project-report.md`, `RENDER-DEPLOYMENT-GUIDE.md`) contain outdated or contradicted claims. Treat `ai-code-generation/` + source code as authoritative.
3. **Track cross-cutting side effects explicitly:** Whenever touching `sgroup`, `memberships`, `phases`, `base_points`, `group_points`, or `eligibility`, verify cache invalidation (`cacheService`), Socket.IO broadcasts (`realtime/events.js`), `audit_logs`, and `activity_points_write_log`.
