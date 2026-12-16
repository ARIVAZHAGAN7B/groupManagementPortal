# Frontend Architecture

> **Source of Truth:** `client/package.json`, `client/vite.config.js`, `client/src/`

---

## 1. Technology Stack [Verified]

| Layer | Technology | Version (`client/package.json`) | Usage Notes |
| --- | --- | --- | --- |
| UI Library | React & React DOM | `^19.2.0` | Uses React 19 `useEffectEvent` (`useRealtimeEvents.js`). |
| Build Tool | Vite + `@vitejs/plugin-react` | `^7.3.1` / `^5.1.1` | Custom `manualChunks` in `vite.config.js`. |
| Routing | `react-router-dom` | `^7.13.0` | Declarative `<Routes>` with `React.lazy` + `<Suspense>`. |
| State Management | `@reduxjs/toolkit` + `react-redux` | `^2.11.2` / `^9.2.0` | RTK Query (`sharedApi`) + 4 legacy slices. |
| HTTP Client | `axios` | `^1.13.5` | `api` instance in `client/src/lib/api.ts` + global `axios` in `AuthContext.jsx`. |
| Realtime | `socket.io-client` | `^4.8.3` | Singleton socket in `client/src/lib/realtime.js`. |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) | `^4.2.0` | Configured in `client/src/App.css` (`@import "tailwindcss"`). |
| Icons | `@mui/icons-material` | `^7.3.8` | 250 icon imports; `@mui/material` (`^7.3.8`) is installed but **unused**. |

---

## 2. Provider Hierarchy & App Bootstrap [Verified]

1. [client/index.html](file:///home/arivu/groupManagementPortal/client/index.html): Runs synchronous FOUC-prevention script setting `data-theme="light|dark"` and `data-theme-mode` from `localStorage["gmp-theme-mode"]`.
2. [client/src/main.jsx](file:///home/arivu/groupManagementPortal/client/src/main.jsx): Wraps `<App />` in `<Provider store={store}>` -> `<ThemeProvider>` -> `<AuthProvider>`. *(Imports empty `index.css`; actual styles come from `App.jsx` importing `App.css`.)*
3. [client/src/App.jsx](file:///home/arivu/groupManagementPortal/client/src/App.jsx):
   - Resets all 4 Redux slices + `sharedApi.util.resetApiState()` whenever `user?.role` or `user?.userId` changes.
   - Routes `/login` -> `<LoginPage />` (eager), `/*` -> `<AdminRoutes />` (`ADMIN`/`SYSTEM_ADMIN`) or `<StudentRoutes />` (other authenticated roles) + `<SupportChatWidget />`.

---

## 3. Routing & Code Splitting [Verified]

- **Admin Routes ([adminRoutes.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/adminRoutes.jsx)):** 31 `React.lazy` pages wrapped in `<AdminLayout>` and `<Suspense>`. Reuses `TeamManagement` and `TeamMembershipManagement` via `scope="TEAM"` vs `scope="EVENT_GROUP"`.
- **Student Routes ([studentRoutes.jsx](file:///home/arivu/groupManagementPortal/client/src/students/studentRoutes.jsx)):** 19 `React.lazy` pages wrapped in `<StudentLayout>` and `<Suspense>`. Reuses scoped team components (`ScopedTeamDirectoryPage`, `ScopedTeamDetailsPage`, `ScopedTeamMembershipsPage`) across Teams and Event Groups.
- **Bundle Chunking ([vite.config.js](file:///home/arivu/groupManagementPortal/client/vite.config.js)):** Splits `node_modules` into `router`, `state`, `mui`, `network`, and `vendor`.

---

## 4. State Management & Data Fetching Architecture [Verified]

```mermaid
flowchart LR
    UI["Pages & Layout Components"] --> RTKQ["RTK Query (sharedApi.js)<br/>PhaseContext, Profile, Membership,<br/>AdminNotifications, DashboardSummary, GroupsDiscovery"]
    UI --> Services["Domain Services (client/src/service/*.api.js)"]
    UI --> LegacySlices["Legacy Redux Slices<br/>(phaseSlice, studentMembershipSlice)"]
    RTKQ --> Services
    Services --> Cache["Client Cache Layer (client/src/lib/api.ts)<br/>cachedGet (MEMORY / localStorage) + tag invalidation"]
    Cache --> Axios["Axios (withCredentials: true)"]
    WS["Socket.IO (lib/realtime.js)"] -->|useRealtimeEvents| UI
    WS -->|refetch / invalidate| RTKQ
```

### Key Architectural Observations [Verified]
- **Dual State Pattern (Technical Debt):** `sharedApi` (`useGetStudentMembershipQuery`, `useGetPhaseContextQuery`) coexists with legacy thunks (`loadStudentMembership` in `myGroup.jsx`/`allGroups.jsx`/`teamRequests.jsx`, and `loadPhaseContext` in `changeDayManagement.tsx`). `adminNotificationsSlice.js` and `profileSlice.js` have zero active callers outside `App.jsx` resets.
- **Two-Layer Client Caching:** RTK Query caches query results for `120s` in Redux, while `client/src/lib/api.ts` also caches raw GET payloads in `memoryCache` / `localStorage` (`SHORT: 30s`, `MEDIUM: 2m`, `LONG: 10m`) using 16 `CLIENT_CACHE_TAGS`. Mutations call `postWithInvalidation`/`putWithInvalidation`/`deleteWithInvalidation` to evict tags.
- **Auth Interceptors ([AuthContext.jsx](file:///home/arivu/groupManagementPortal/client/src/utils/AuthContext.jsx)):** Attaches response interceptors to both global `axios` and `api` (`lib/api.ts`) to clear client cache and log out on `"Not authenticated"` / `"Invalid or expired token"`.
- **Unused Legacy Modules:** `client/src/hooks/useAxios.jsx` and `client/src/shared/routes/DashboardGate.jsx` are dead code.
