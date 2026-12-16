# Repository Folder Structure

> **Source of Truth:** Direct filesystem audit of `/home/arivu/groupManagementPortal`. There is no root `package.json`; `client/` and `server/` are independent Node packages.

---

## 1. Root Layout [Verified]

```text
groupManagementPortal/
├── .github/workflows/ci.yml        # GitHub Actions CI (server Jest + client lint/build)
├── .gitignore
├── docker-compose.yml              # MySQL 8, Redis 7, clustered server, Nginx client
├── README.md                       # Primary repo overview & local setup guide
├── docs/                           # Legacy/feature docs (OD guides, scaling, Render deploy, project report)
├── ai-code-generation/             # AI-first single source of truth engineering docs (this directory)
├── client/                         # Vite + React 19 SPA
└── server/                         # Node.js + Express 5 + Socket.IO + MySQL 8 API
```

---

## 2. Frontend Structure (`client/`) [Verified]

```text
client/
├── Dockerfile                      # Multi-stage: node:20-alpine build -> nginx:1.27-alpine runtime
├── nginx.conf                      # SPA fallback + /api/, /socket.io/, /uploads/ reverse proxy + edge rate limits
├── eslint.config.js                # ESLint flat config (lints **/*.{js,jsx} ONLY — omits .ts/.tsx!)
├── index.html                      # Inter font + FOUC theme bootstrap script
├── vite.config.js                  # React + Tailwind v4 plugins + manualChunks splitting
├── package.json
├── public/                         # Static favicon & gmp_icon.png
└── src/
    ├── App.jsx                     # Top-level Router (/login, /* role gate) + Redux reset + SupportChatWidget
    ├── App.css                     # 700-line Tailwind v4 @import, @theme brand tokens, dark overrides
    ├── index.css                   # Empty (0 bytes), imported by main.jsx
    ├── main.jsx                    # Redux Provider -> ThemeProvider -> AuthProvider
    ├── assets/                     # Optimized logos/icons, Icons.jsx, Image.jsx
    ├── hooks/                      # useAdaptiveNow, useAxios (unused), useClientPagination, useDebounced*, useRealtimeEvents
    ├── lib/
    │   ├── api.ts                  # Axios client + cachedGet + tag invalidation (MEMORY / localStorage)
    │   └── realtime.js             # Socket.IO client singleton + REALTIME_EVENTS constants
    ├── service/                    # 19 domain API wrappers (*.api.js)
    ├── store/
    │   ├── store.js                # Redux store configuration
    │   ├── hooks.js                # Typed/wrapped useAppDispatch, useAppSelector
    │   ├── api/sharedApi.js        # RTK Query API (PhaseContext, Profile, StudentMembership, AdminNotifications, DashboardSummary, GroupsDiscovery)
    │   └── slices/                 # 4 legacy slices (adminNotifications, phase, profile, studentMembership)
    ├── utils/                      # AuthContext.jsx, useAuth.js
    ├── shared/
    │   ├── components/             # Card, StatusBadge, TabsNav, Workspace*, OnDuty*, LeadershipGapChips, support/*, theme/*
    │   ├── constants/              # pagination.js (DEFAULT_PAGE_SIZE=30, [30, 50, 100])
    │   ├── pages/                  # LoginPage.jsx, SupportPage.jsx
    │   ├── routes/                 # DashboardGate.jsx (unused)
    │   ├── theme/                  # ThemeContext.jsx, useTheme.js
    │   └── utils/                  # leadershipRoles.js
    ├── admin/
    │   ├── adminRoutes.jsx         # 31 lazy pages across 36 <Route> entries
    │   ├── components/             # layout/adminLayout, ui/*, domain subfolders (dashboard, eligibility, events, groups, etc.)
    │   └── pages/                  # 30 admin pages (.jsx and .tsx) + groups/ & events/ subpages
    └── students/
        ├── studentRoutes.jsx       # 19 lazy pages across 25 <Route> entries
        ├── components/             # layout/studentLayout, ui/*, domain subfolders (allGroups, events, hubs, leaderboard, myGroup, requests, teams)
        └── pages/                  # 18 student pages (.jsx)
```

---

## 3. Backend Structure (`server/`) [Verified]

```text
server/
├── Dockerfile                      # node:20-alpine -> npm run start:cluster
├── knexfile.js                     # MySQL2 Knex configuration
├── cluster.js                      # Multi-worker cluster manager (WEB_CONCURRENCY / max 8)
├── server.js                       # HTTP server, runMigrations(), Worker-1 jobs/warmups, Socket.IO init
├── app.js                          # Express 5 app, compression, CORS, static /uploads, /api/* mounts, 404/error handler
├── getProfiles.js                  # GET /api/profile controller
├── config/                         # env.js (strict startup validation), db.js (mysql2 pool), runtime.js (CORS & cookies)
├── controllers/                    # auth.controller.js, register.controller.js
├── routes/                         # auth.routes.js, register.routes.js
├── middlewares/                    # auth.middleware.js, role.middleware.js, rateLimit.middleware.js
├── jobs/                           # phaseEndScheduler.js, phaseFinalization.cron.js
├── realtime/                       # socket.js, events.js, realtime.repository.js
├── utils/                          # cacheService.js, jwt.js, pagination.js, department.service.js
├── migrations/                     # 3 Knex migrations + migrations/README.md
├── sql/                            # core-auth.schema.sql, core-auth.performance.sql, performance-indexes.sql
├── scripts/                        # applySchema, applyPerformanceIndexes, bootstrapAdmin, checkMySqlTuning, load-test, quickBench, resetDatabase, runMigrations, schemaFiles, seedAll, tableCounts, verifySeededData
├── uploads/on-duty-proofs/         # Uploaded OD proof files (PDF/JPG/PNG/WEBP)
├── __tests__/                      # 7 Jest/Supertest unit & API test suites
└── modules/                        # 23 domain module directories:
    ├── activityPointsWrite/
    ├── audit/
    ├── eligibility/
    ├── event/
    ├── eventJoinRequest/
    ├── eventTeamInvitation/
    ├── group/
    ├── groupPoint/
    ├── groupTierChange/
    ├── groupTierRequest/
    ├── hub/
    ├── joinRequest/
    ├── leadershipRequest/
    ├── membership/
    ├── onDuty/
    ├── phase/
    ├── section/
    ├── support/
    ├── systemConfig/
    ├── systemMetrics/
    ├── team/
    ├── teamChangeTier/
    └── teamTarget/
```

---

## 4. Placement Rules for New Code [Verified + Proposed]

- **New backend domain:** Create `server/modules/<camelCaseName>/` with `<name>.{routes,validation,controller,service,repository}.js` + a Knex migration in `server/migrations/` (and keep `schemaFiles.js` in sync until consolidated). Mount in `server/app.js`.
- **New frontend page:** Place under `client/src/admin/pages/` or `client/src/students/pages/` (or `shared/pages/` if role-agnostic), extract domain components into `components/<domain>/`, add lazy route in `adminRoutes.jsx` / `studentRoutes.jsx`, and add API calls in `client/src/service/<domain>.api.js` using `api` / `cachedGet` from `client/src/lib/api.ts`.
