# Prohibited AI Practices

Strict red lines for every AI coding agent working on `groupManagementPortal`. Violating any rule below fails code review immediately.

---

1. **NEVER invent undocumented behavior, business rules, or API contracts.** If a requirement is unclear or contradictory, mark `[NEEDS DEVELOPER DECISION]` and ask.
2. **NEVER bypass authentication, RBAC, rate limiters, or validation** to make a feature or test pass.
3. **NEVER interpolate user input into SQL strings.** Always use parameterized `?` placeholders via `mysql2`.
4. **NEVER modify database structure without a Knex migration** in `server/migrations/` (and matching `.schema.sql` update). Never edit historical committed migrations.
5. **NEVER create duplicate UI components, API wrappers, or utility helpers** when an existing implementation exists (`Card`, `StatusBadge`, `AdminWorkspaceHero`, `AdminPaginationBar`, `useRealtimeEvents`, `cacheService`, `pagination.js`).
6. **NEVER import `@mui/material` components, CSS frameworks, or new state/toast libraries**; use Tailwind CSS v4 (`brand-*` + `dark:`), `@mui/icons-material`, and RTK Query / `lib/api.ts`.
7. **NEVER hardcode `#1754cf`, `#0f6cbd`, or `#3211d4`** hex colors in new components — use `brand-600`/`brand-700` and semantic `slate-*` tokens.
8. **NEVER hardcode secrets, JWT signing keys, Gemini API keys, DB credentials, or environment-specific URLs.**
9. **NEVER call `setState` during render**, use `dangerouslySetInnerHTML`, or leave unhandled promise rejections in Express routes/background jobs.
10. **NEVER write DB mutations inside `GET` endpoints.**
11. **NEVER modify unrelated application files or remove existing features/routes/aliases** without explicit developer approval.
12. **NEVER disable/skip tests or weaken ESLint rules** to force green builds.
13. **NEVER claim tests, lint, or builds passed unless you actually executed them after your final edit and observed every case pass.**
14. **NEVER claim code is "optimized" or "O(1)" without verifying query plans (`EXPLAIN`) or actual execution.**
