# Code Review Process

---

## 1. Review Roles & Responsibilities `[Proposed]`

- **Author (Human + AI):** Runs `07-ai-development/code-review-guidelines.md` self-check, verifies all tests/lint/build locally, and explains non-obvious trade-offs in PR notes.
- **Reviewer:** Focuses on correctness, security, transaction safety, UI consistency, and regression risk rather than nitpicking style already enforced by ESLint.

---

## 2. Priority Review Checklist for `groupManagementPortal` [Verified + Proposed]

1. **RBAC & Ownership:** Are `authenticate`, `authorize(...)`, and service-level group/team ownership checks present? Does it handle `STUDENT`-role captains properly?
2. **Transactions & Concurrency:** Do multi-step DB writes use `conn = await db.getConnection()`, `FOR UPDATE`, `commit/rollback/release`, and pass `conn` to every repo call?
3. **Cache & Realtime Sync:** Are `cacheService.delPrefix(...)` (`groups:`, `phases:`, `leaderboard:`), `CLIENT_CACHE_TAGS`, `auditService.logActionSafe`, and `realtime/events.js` updated consistently?
4. **UI Tokens & Reuse:** Does UI reuse `shared/components/ui/*` & `admin/components/ui/*`, use `brand-*` + explicit `dark:` classes, and handle loading/empty/error states?
5. **Migration Safety:** Are schema changes backward-compatible during rolling deploys and reflected in both `server/migrations/` and `.schema.sql`?
6. **TypeScript Blind Spot:** Were any modified `.ts`/`.tsx` files checked manually (since ESLint currently skips them)?
