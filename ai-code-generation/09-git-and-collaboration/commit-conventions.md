# Commit Conventions

> **Status:** `[Proposed]` — No commit-lint hook (`commitlint`/`husky`) exists in the repository today; adopting Conventional Commits keeps AI-assisted and human changes readable and revertible.

---

## 1. Commit Message Format `[Proposed]`

```text
<type>(<scope>): <imperative summary in <= 72 chars>

[optional body explaining WHY, breaking changes, or migration notes]
```

### Standard Types
- `feat`: New user-facing feature or API capability
- `fix`: Bug fix (e.g., `fix(eligibility): use calculated_at in phase group leaderboard`)
- `docs`: Documentation only (`ai-code-generation/`, `README.md`)
- `refactor`: Code restructuring without behavior change
- `perf`: Query, caching, indexing, or bundle optimization
- `test`: Adding or updating Jest/Supertest tests
- `chore`: CI, Docker, dependency, or config updates

### Recommended Scopes
`auth`, `groups`, `membership`, `join-requests`, `leadership`, `phase`, `eligibility`, `events`, `teams`, `hubs`, `on-duty`, `support`, `system-config`, `audit`, `ui`, `db`, `ci`, `docs`.

---

## 2. Commit Hygiene Rules

1. **Never commit secrets or local `.env` files** (verify `.gitignore` covers `server/.env` and `client/.env`).
2. **Never commit `server/uploads/` user test artifacts** accidentally created during manual testing.
3. **Commit Knex migrations alongside the code that depends on them** (`server/migrations/README.md`).
4. **Keep commits atomic:** Separate formatting/cleanup from functional logic changes when possible.
