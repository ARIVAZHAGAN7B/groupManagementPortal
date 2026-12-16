# CI/CD Guidelines

> **Source of Truth:** [.github/workflows/ci.yml](file:///home/arivu/groupManagementPortal/.github/workflows/ci.yml).

---

## 1. Current GitHub Actions Pipeline [Verified]

Triggered on `push` and `pull_request` to `main`:

| Job | Working Dir | Steps | Runner |
| --- | --- | --- | --- |
| `server-tests` | `server/` | `actions/checkout@v4` -> `setup-node@v4` (`20`) -> `npm install` -> `npm test` | `ubuntu-latest` |
| `client-checks` | `client/` | `actions/checkout@v4` -> `setup-node@v4` (`20`) -> `npm install` -> `npm run lint` -> `npm run build` | `ubuntu-latest` |

---

## 2. Verified Gaps & Proposed CI Improvements [Verified + Proposed]

1. **Dependency Caching & Deterministic Installs (`[Proposed]`):** CI uses `npm install` without `cache: 'npm'` or `npm ci`, which is slower and can drift from `package-lock.json`.
2. **TypeScript Blind Spot (`[Verified]`):** `npm run lint` only checks `*.{js,jsx}` and `npm run build` runs `vite build` (esbuild/Rollup strips types without type-checking). Add `tsc --noEmit` + ESLint TS coverage once `tsconfig.json` is added (`[NEEDS DEVELOPER DECISION]`).
3. **No MySQL Service Container in CI (`[Proposed]`):** Add a `mysql:8.0` service job running `npm run migrate`, `npm run schema:apply`, `npm run indexes:apply`, `npm run seed`, and `npm run seed:verify` so SQL/migration bugs are caught before merge.
4. **No Automated CD / Container Build Push (`[Verified]`):** No deployment or Docker image push workflow exists today; deployments are manual.
5. **Never skip CI checks** or modify `.github/workflows/ci.yml` to weaken/remove test or lint steps.
