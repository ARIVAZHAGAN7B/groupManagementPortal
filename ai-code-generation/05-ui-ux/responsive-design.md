# Responsive Design Standards

> **Source of Truth:** `client/src/App.css`, `AdminLayout`, `StudentLayout`, `*DesktopTable.jsx`, `*MobileCards.jsx`.

---

## 1. Breakpoints & Layout Adaptation [Verified]

The application uses Tailwind CSS v4 standard breakpoints:

| Breakpoint | Min Width | Primary Layout Behavior |
| --- | --- | --- |
| Base (Mobile) | `0px` | Single-column grids, slide-over sidebar drawer (`-translate-x-full`), card-based data lists (`lg:hidden`), stacked hero headers (`flex-col`). |
| `sm` | `640px` | 2-column KPI grids (`sm:grid-cols-2`), inline filter selects (`sm:w-[180px]`), horizontal pagination controls. |
| `md` | `768px` | Hero header split (`md:flex-row md:items-center`), wrap filter bar (`md:flex-row md:flex-wrap`), increased padding (`p-5 md:p-6`). |
| `lg` | `1024px` | **Major Navigation & Table Breakpoint:** Sidebar switches from slide-over drawer to static `220px` column (`lg:static lg:translate-x-0`), mobile menu toggle hidden (`lg:hidden`), mobile card lists swap to full desktop data tables (`hidden lg:block`). |
| `xl` | `1280px` | 4-column dashboard stats grids (`xl:grid-cols-4`) and wide analytics panels. |

---

## 2. Mandatory Responsive Rules [Verified + Proposed]

1. **Dual Data Presentation (`lg` split):** Never render wide multi-column HTML `<table>` elements unguarded on mobile without either a responsive `lg:hidden` mobile card view (`AdminMobileCardList` / `*MobileCards.jsx`) or `overflow-x-auto` fallback.
2. **Prevent Horizontal Page Overflow:** `<main>` uses `min-w-0` inside the flex shell (`adminLayout.jsx:52`, `studentLayout.jsx:47`). Keep text labels in sidebars/headers truncated (`truncate`) and flex children `min-w-0`.
3. **Header Density:** Header metadata pills (phase timer, change date, targets) must hide secondary details below `md`/`xl` (`hidden md:flex` / `hidden xl:flex`) so the `64px` top bar never wraps or overflows on mobile.
4. **Modals on Small Screens:** Wrap modal contents with `max-h-[calc(100vh-3rem)] overflow-y-auto` and outer padding `p-4 py-6` (matching `AdminFormModal.jsx`).
5. **Render-Phase State Fix Warning:** `adminLayout.jsx:18-21` and `studentLayout.jsx:13-16` currently call `setMobileMenuOpen(false)` during render when `location.pathname` changes. In new layout/navigation code, close drawers inside `onNavigate` handlers or a `useEffect`, never during render.
