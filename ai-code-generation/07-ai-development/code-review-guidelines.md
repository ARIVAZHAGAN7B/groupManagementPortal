# AI-Generated Code Review Guidelines

Checklist for reviewing code produced by AI coding agents (self-review by AI and peer review by developers).

---

## 1. Functional & Domain Integrity
- [ ] Matches `01-product/business-rules.md` (policy flags from `systemConfigService`, Change Day, Freeze/Archived checks, leadership uniqueness, hub quotas).
- [ ] Preserves existing `STUDENT` / `CAPTAIN` / `ADMIN` / `SYSTEM_ADMIN` permissions without breaking student-role captains.
- [ ] Multi-step mutations run inside `db.getConnection()` transactions with `FOR UPDATE` row locks and `rollback()` + `release()`.

## 2. Backend Quality, Security & Performance
- [ ] Every route has `authenticate`, explicit `authorize(...)`, appropriate `rateLimiters.*`, and Joi validation (`*.validation.js`).
- [ ] All SQL queries live in `*.repository.js`, accept `executor = db`, and use `?` parameterized bindings.
- [ ] No N+1 queries introduced; list endpoints support pagination (`server/utils/pagination.js`).
- [ ] Cache keys invalidated (`cacheService.delPrefix`) on all mutations affecting `groups:`, `phases:`, or `leaderboard:`.
- [ ] Audit logging (`auditService.logActionSafe`) and Socket.IO broadcasts (`realtime/events.js`) wired for state-changing operations.
- [ ] No raw stack traces, secrets, or internal DB errors returned in production responses.

## 3. Frontend Quality & UI Consistency
- [ ] Reuses existing primitives (`Card`, `StatusBadge`, `TabsNav`, `AdminWorkspaceHero`, `AdminFilterBar`, `AdminPaginationBar`, `AdminFormModal`, `AdminMobileCards`).
- [ ] Uses Tailwind v4 `brand-*` tokens and explicit `dark:` variants (no `#1754cf`/`#0f6cbd`, no `@mui/material`).
- [ ] Handles loading, empty, error, and populated states cleanly; handles desktop tables (`hidden lg:block`) + mobile cards (`lg:hidden`).
- [ ] Uses `client/src/service/*.api.js` + `client/src/lib/api.ts` (or `sharedApi.js`), not raw `axios` or legacy Redux slices.
- [ ] No `setState` during render; search inputs and realtime refetches debounced; new pages lazy-loaded.

## 4. Verification & Diff Hygiene
- [ ] Diff touches only files required by the task; no unrelated reformatting or deleted comments.
- [ ] `npm --prefix server test`, `npm --prefix client run lint`, and `npm --prefix client run build` actually executed and observed passing after final edit.
