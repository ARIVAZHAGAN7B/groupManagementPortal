# Page Layout & Navigation Standards

> **Source of Truth:** [adminLayout.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/layout/adminLayout.jsx), [studentLayout.jsx](file:///home/arivu/groupManagementPortal/client/src/students/components/layout/studentLayout.jsx), [adminHeader.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/adminHeader.jsx), [studentHeader.jsx](file:///home/arivu/groupManagementPortal/client/src/students/components/ui/studentHeader.jsx), `sideBar.jsx`.

---

## 1. Shell & Viewport Structure [Verified]

Both Admin and Student workspaces share an identical application shell:
- **Outer Container:** `flex h-screen flex-col overflow-hidden bg-slate-50 dark:bg-slate-950`
- **Top Header (`<header>`):** Fixed `h-16` (`64px`), `border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900`, horizontal padding `px-4 lg:px-8`.
  - Left: Mobile hamburger toggle (`lg:hidden`) + brand logo + live phase badge/countdown + change date + phase targets (plus student rejoin deadline countdown in `StudentHeader`).
  - Right: `ThemeModeControl`, live notification bell + modal (`AdminHeader`), and user identity/role badge (`adminId` or `studentId`).
- **Left Sidebar (`<aside>`):** Width `220px` (`SIDEBAR_W = 220`). Fixed slide-over drawer (`z-50`, `-translate-x-full` -> `translate-x-0`) on `< lg` screens, static docked sidebar (`lg:static`) on `>= 1024px`.
- **Main Scrollable Canvas (`<main>`):** `flex-1 min-w-0 overflow-y-auto`.
  - *Exception:* `AdminLayout` applies `bg-[#f6f6f8] dark:bg-slate-900/50` flush shell on `/phase-configuration`, `/phase-creation`, `/phase-history`.

---

## 2. Navigation Organization [Verified]

### Admin Sidebar (`client/src/admin/components/ui/sideBar.jsx`)
4 collapsible accordion sections (persisted in `localStorage["gmp.admin.sidebar.sections"]`):
1. **Command Center:** Dashboard (`/`), Audit Logs (`/audit-logs`)
2. **Student & Group Ops:** Group Directory (`/groups`), Group Memberships (`/membership-management`), Student Roster (`/student-management`), Leadership Requests (`/leadership-management` + live alert badge), Tier Change Requests (`/tier-management`)
3. **Activities & Events:** Team Management (`/team-management`), Hub Management (`/hub-management`), Event Lifecycles (`/event-management`), Event Groups (`/event-group-management`), Event Join Requests (`/event-join-requests`), On-Duty Events (`/on-duty-management`), On-Duty Requests (`/on-duty-requests`), Team Targets (`/team-target-management`)
4. **Academic & Phase Engine:** Phase Planner & History (`/phase-history`), Create Phase (`/phase-creation`), Eligibility & Multipliers (`/eligibility`), Base Points Rules (`/base-points`), Change Day Rules (`/change-day-management`), Incubation Settings (`/incubation-configuration`), Holiday Calendar (`/holiday-management`)
- **Utility Footer:** Support Triage Queue (`/support-triage`), Help & Support (`/support`), Settings (`/settings`), Logout.
- *Note:* `/team-membership-management`, `/hub-membership-management`, and `/event-group-membership-management` are routed in `adminRoutes.jsx` and reached via in-page links, not top-level sidebar items.

### Student Sidebar (`client/src/students/components/ui/sideBar.jsx`)
4 static sections:
1. **Overview:** Dashboard (`/`)
2. **My Space:** My Group (`/my-group`), My Teams (`/my-teams`), My Hubs (`/my-hubs`), My Event Groups (`/my-event-groups`), My On-Duty (`/on-duty`)
3. **Explore & Join:** All Groups (`/groups`), All Teams (`/teams`), All Hubs (`/hubs`), Events Calendar (`/events`)
4. **Activity & Rankings:** Request Center (`/requests`), Leaderboard (`/leaderboard`), Eligibility Points (`/eligibility`)
- **Utility Footer:** Help & Support (`/support`), Logout. *(Bug noted: `/support` uses `utilityButtonClass` instead of `linkClass`, missing the active brand bar.)*

---

## 3. Standard Page Composition Order [Verified]

Standard management and student workspace pages follow this vertical stack inside `<main>`:
1. **Hero / Header Banner:** `AdminWorkspaceHero` or `WorkspacePageHeader` (eyebrow, title, count/status meta, primary CTA action buttons).
2. **Summary Metrics Grid (when applicable):** 2–4 column KPI cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
3. **Tabs (when applicable):** `TabsNav` (`pill` or `line`).
4. **Filter Bar:** `AdminFilterBar` or `WorkspaceFilterBar` (search + select dropdowns + reset button).
5. **Data View:** Desktop `<table>` inside `hidden lg:block` card + Mobile card list inside `lg:hidden`.
6. **Pagination Bar:** `AdminPaginationBar` (`30 / 50 / 100` rows per page).
7. **Contextual Modals:** `AdminFormModal` or domain modal overlays.
