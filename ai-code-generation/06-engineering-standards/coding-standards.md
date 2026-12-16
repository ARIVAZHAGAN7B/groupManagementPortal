# Coding Standards

> **Source of Truth:** `server/package.json`, `client/package.json`, `client/eslint.config.js`, and existing module conventions.

---

## 1. Module Systems & Languages [Verified]

- **Backend (`server/`):** CommonJS (`"type": "commonjs"` in `server/package.json`), plain JavaScript (Node 20 LTS). Use `require(...)` and `module.exports = { ... }` (or `exports.fn = ...`).
- **Frontend (`client/`):** ES Modules (`"type": "module"` in `client/package.json`). Primarily `.jsx` and `.js`, with 6 TypeScript files (`lib/api.ts`, `changeDayManagement.tsx`, `eventManagement.tsx`, `hubManagement.tsx`, `incubationConfiguration.tsx`, `teamManagement.tsx`).
- **Tooling Gap [Verified]:**
  - `client/eslint.config.js` only checks `**/*.{js,jsx}` (`no-unused-vars` with `varsIgnorePattern: '^[A-Z_]'`, `react-hooks`, `react-refresh`).
  - There is **no `tsconfig.json`** or `tsc` script, so `.ts`/`.tsx` files are neither type-checked nor linted by CI.
  - **Rule:** Write new frontend modules in `.jsx`/`.js` (matching 97% of `client/src/` and covered by ESLint) unless TypeScript is explicitly requested and `tsconfig.json` + ESLint TS support are added `[NEEDS DEVELOPER DECISION]`.

---

## 2. Backend Coding Conventions [Verified]

1. **Strict Layer Separation (`routes -> validation -> controller -> service -> repository`):**
   - `*.routes.js`: Route declarations and middleware composition only. Zero business logic or SQL.
   - `*.validation.js`: Joi request validation returning `400`.
   - `*.controller.js`: Extract `req.user`, `req.params`, `req.query`, `req.body`; call service; log audit (`auditService.logActionSafe`); trigger realtime broadcasts; send JSON response.
   - `*.service.js`: Domain rules, policy checks (`systemConfigService`), transactions (`db.getConnection()`), cache (`cacheService`), cross-module service calls. Zero raw SQL (`SELECT`/`INSERT`/`UPDATE`) inside services (avoid the pattern seen in `leadershipRequest.service.js` and `membership.service.js` where some SQL leaked into services).
   - `*.repository.js`: Pure parameterized `mysql2` queries accepting `executor = db` as the final parameter for transaction participation.
2. **Async/Await & Resource Cleanup:** Always wrap `db.getConnection()` transactions in `try { await conn.beginTransaction(); ... await conn.commit(); } catch (err) { await conn.rollback(); throw err; } finally { conn.release(); }`.
3. **No Floating Mutations:** Do not write DB state inside `GET` endpoints (avoid the legacy pattern in `eventTeamInvitation.service.js:getMyInvitations` and `teamChangeTier.service.js:ensureAdminActor`).

---

## 3. Frontend Coding Conventions [Verified]

1. **API Calls via Service Layer Only:** Never call `axios` directly inside pages or components. Add functions in `client/src/service/<domain>.api.js` using `api`, `cachedGet`, `postWithInvalidation`, `putWithInvalidation`, or `deleteWithInvalidation` from `client/src/lib/api.ts`.
2. **Shared Data via RTK Query (`sharedApi.js`):** Use `sharedApi` hooks for cross-page state (`PhaseContext`, `Profile`, `StudentMembership`, `AdminNotifications`, `DashboardSummary`, `GroupsDiscovery`). Do **not** add new thunks to legacy `client/src/store/slices/`.
3. **React 19 Hooks Purity:**
   - Never call `setState` synchronously during render (avoid the anti-pattern in `adminLayout.jsx`, `studentLayout.jsx`, and `useClientPagination.js`).
   - Do not set state synchronously inside `useEffect` when derived state or event handlers suffice.
   - Wrap realtime callbacks with `useRealtimeEvents` (React 19 `useEffectEvent`) and `useDebouncedCallback` when triggering refetches.
4. **No `React.lazy` Missing Fallbacks:** All page-level routes in `adminRoutes.jsx` and `studentRoutes.jsx` use `React.lazy` inside `<Suspense>`.
