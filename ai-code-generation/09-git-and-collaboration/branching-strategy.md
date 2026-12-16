# Branching Strategy

> **Verified Fact:** `.github/workflows/ci.yml` triggers CI checks on pushes and pull requests to `main`. No automated branch-protection or merge-queue config exists in the repository; the branching model below is `[Proposed]` to prevent parallel developer/AI conflicts.

---

## 1. Branch Topology `[Proposed]`

- **`main`:** Protected production-ready branch. Never commit directly to `main`; all changes enter via PRs passing `.github/workflows/ci.yml`.
- **Short-Lived Working Branches:** Create one branch per scoped task/PR from latest `main`:
  - `feat/<domain>-<short-summary>` (new features, e.g., `feat/on-duty-proof-auth`)
  - `fix/<domain>-<short-summary>` (bug fixes, e.g., `fix/eligibility-leaderboard-phase-column`)
  - `docs/<short-summary>` (documentation updates)
  - `chore/<short-summary>` (dependencies, CI, tooling)
  - `perf/<domain>-<short-summary>` (query/cache/bundle optimizations)
  - `sec/<short-summary>` (security hardening)

---

## 2. Parallel AI & Multi-Developer Isolation Rules `[Proposed]`

1. **One task = one branch = one cohesive PR.** Do not bundle unrelated refactors or multiple domains into one branch.
2. **Avoid cross-agent collisions on shared hotspots:** Coordinate before editing high-contention files (`server/app.js`, `client/src/App.css`, `client/src/admin/adminRoutes.jsx`, `client/src/students/studentRoutes.jsx`, `client/src/store/api/sharedApi.js`, `server/migrations/*`).
3. **Migration Timestamp Collisions:** Always generate Knex migrations immediately before committing (`npx knex migrate:make ...`) and verify `npm run migrate:status` after rebasing on `main`.
4. **Delete merged branches** immediately after PR merge to keep the repository clean.
