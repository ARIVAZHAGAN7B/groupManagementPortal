# Feature Implementation Workflow & Edge-Case Playbook

Defines how AI agents must handle common engineering situations in `groupManagementPortal`.

---

## 1. Handling Ambiguity, Legacy Code & Bugs

| Situation | Mandatory AI Behavior |
| --- | --- |
| **Ambiguous Requirements** | Stop and ask the developer or flag `[NEEDS DEVELOPER DECISION]`. Never guess business thresholds, role permissions, or state transitions. |
| **Missing Context** | Inspect the actual source files (`server/modules/*`, `client/src/*`) before proposing changes. State explicitly what was verified vs unknown. |
| **Conflicting Documentation** | Treat actual source code (`server/`, `client/`) as ground truth for current behavior, report the conflict between `docs/` / `ai-code-generation/` and source code, and confirm intent if the doc describes an unimplemented rule (e.g., Faculty-before-HOD OD order). |
| **Existing Bugs Outside Task Scope** | Do **not** silently rewrite unrelated code. Document the bug in your report (or `11-project-planning/technical-debt.md` if documenting) and ask before fixing unless directly blocking your task. |
| **Legacy Code Patterns** | Do not propagate known anti-patterns (e.g., raw SQL in services, `setState` during render, unvalidated `:id` params, missing `dark:` classes, `#1754cf` hex literals, or per-worker stale memory caches). Follow the documented target standards in `05-ui-ux/` and `06-engineering-standards/`. |

---

## 2. High-Impact Change Rules

- **Database Migrations:** Never alter existing tables without creating a new Knex migration (`npx knex migrate:make ... --knexfile knexfile.js`) and updating `schema-reference.md` / `.schema.sql` files. Always wait for approval before changing schema constraints or dropping columns.
- **API Changes:** Preserve backward compatibility on existing routes (`api-versioning.md`), add Joi validation (`*.validation.js`), attach `authenticate` + `authorize(...)` + `rateLimiters.*`, and update `client/src/service/*.api.js` + `api-contracts.md`.
- **Refactoring:** Keep refactors strictly local to the task. Large cross-module refactors (e.g., extracting `getStudentIdByUserId` across 11 modules or unifying `STUDENT` vs `CAPTAIN` roles) require an explicit approved plan first.
- **New Dependencies:** Never add npm packages without developer approval (`dependency-management.md`).
- **Security-Sensitive Code (`auth`, `register`, `role.middleware`, `onDuty` uploads, `support` AI):** Require explicit review of auth checks, input limits, SQL parameterization, rate limits, and error masking before finalizing.
- **Performance-Sensitive Code (`eligibility`, `group`, `phase.finalization`, `leaderboard`):** Check for N+1 queries, verify `FOR UPDATE` lock ordering to avoid deadlocks, verify `cacheService.delPrefix(...)` invalidation, and inspect MySQL query plans (`EXPLAIN`).
