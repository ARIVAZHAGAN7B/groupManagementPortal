# Component Design Principles

> **Source of Truth:** `client/src/shared/components/`, `client/src/admin/components/`, `client/src/students/components/`.

---

## 1. Decompose Pages into Domain Sections [Verified]

Avoid monolithic 1,000+ line page files. Follow the established decomposition seen in `admin/components/groups/`, `admin/components/dashboard/`, `students/components/myGroup/`, and `students/components/leaderboard/`:
- **Page Container (`pages/...`):** Owns data fetching, query/realtime hooks, filter/modal state, and wires callbacks down.
- **Presentation Subcomponents (`components/<domain>/`):**
  - `<Domain>Hero.jsx` (wraps `AdminWorkspaceHero` or `WorkspacePageHeader`)
  - `<Domain>Filters.jsx` (wraps `AdminFilterBar` or `WorkspaceFilterBar`)
  - `<Domain>DesktopTable.jsx` (`hidden lg:block`)
  - `<Domain>MobileCards.jsx` (`lg:hidden`, using `AdminMobileCardList`)
  - `<Domain>Modal.jsx` (wraps `AdminFormModal`)
  - `<domain>.constants.js` (status badge maps, filter options, column configs)

---

## 2. Parameterize Variants Instead of Duplicating [Verified]

- **Good Existing Pattern to Follow:**
  - `TeamManagement` (`teamManagement.tsx`) & `TeamMembershipManagement` (`teamMembershipManagement.jsx`) parameterize `scope="TEAM" | "EVENT_GROUP"` via `teamManagement.constants.js`.
  - `ScopedTeamDirectoryPage.jsx`, `ScopedTeamDetailsPage.jsx`, `ScopedTeamMembershipsPage.jsx` parameterize student Teams vs Event Groups via `teamScope.constants.js`.
- **Anti-Pattern to Avoid:** Do not copy-paste an entire page/table just to swap labels or API endpoints — extract shared props/config maps instead.

---

## 3. Keep Components Pure & Focused [Verified + Proposed]

1. **No direct API calls inside reusable UI primitives** (`Card`, `StatusBadge`, `TabsNav`, `AdminPaginationBar`, `AdminFormModal`) — pass data and callbacks via props.
2. **Isolate side effects:** Keep `useEffect` limited to subscriptions, DOM sync (`ThemeContext`), or external data loading; never mutate state during render.
3. **Keep Tailwind class composition readable:** Use local `joinClasses` / array `.join(" ")` helpers or `STATUS_CONFIGS` lookup maps (as in `StatusBadge.jsx` and `AdminWorkspaceHero.jsx`) instead of deeply nested inline ternaries.
4. **Protect against prop drift:** Define sensible defaults in destructured props (`limit = DEFAULT_PAGE_SIZE`, `variant = "default"`).
