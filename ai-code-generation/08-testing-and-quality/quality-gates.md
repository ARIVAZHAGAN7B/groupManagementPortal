# Quality Gates

---

## 1. Automated CI Quality Gates (`.github/workflows/ci.yml`) [Verified]

Every push and pull request targeting `main` MUST pass both GitHub Actions jobs:
1. **`server-tests`:** `cd server && npm install && npm test` (all Jest & Supertest suites pass with `--runInBand`).
2. **`client-checks`:** `cd client && npm install && npm run lint && npm run build` (ESLint passes with 0 errors across `*.{js,jsx}` and Vite production bundle succeeds).

---

## 2. Pre-PR Definition of Done Checklist [Verified + Proposed]

Every PR (human or AI-generated) must verify:

### Code & Correctness
- [ ] Only files scoped to the task are modified; no unrelated refactoring.
- [ ] All SQL queries use `?` placeholders in `*.repository.js`; transactions (`FOR UPDATE`, `commit`/`rollback`/`release`) guard multi-step writes.
- [ ] New/changed routes include `authenticate`, `authorize(...)`, `rateLimiters.*`, and Joi validation.
- [ ] Cache prefixes (`groups:`, `phases:`, `leaderboard:`) are invalidated on all relevant mutations.
- [ ] Frontend reuses existing `shared/components/ui/*` and `admin/components/ui/*` primitives, uses `brand-*` + explicit `dark:` classes, and handles loading/empty/error states.
- [ ] Any `.ts` / `.tsx` files touched are manually type-checked and reviewed (since ESLint currently skips them).

### Database & Environment
- [ ] Schema changes include a new Knex migration in `server/migrations/` (and matching `.schema.sql` update).
- [ ] New environment variables are documented in `server/.env.example` / `client/.env.example` and `10-infrastructure-and-deployment/environment-management.md`.

### Verification & Docs
- [ ] `npm --prefix server test` passed after final edit (output observed).
- [ ] `npm --prefix client run lint` and `npm --prefix client run build` passed after final edit (output observed).
- [ ] Relevant `ai-code-generation/` docs updated (`api-contracts.md`, `schema-reference.md`, `component-guidelines.md`, `technical-debt.md`).
