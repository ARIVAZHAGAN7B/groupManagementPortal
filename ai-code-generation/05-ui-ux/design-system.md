# UI/UX Design System

> **Source of Truth:** [client/src/App.css](file:///home/arivu/groupManagementPortal/client/src/App.css), [client/index.html](file:///home/arivu/groupManagementPortal/client/index.html), [client/src/shared/theme/ThemeContext.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/theme/ThemeContext.jsx), `client/src/shared/components/`, `client/src/admin/components/ui/`.
> **Figma Designs:** None referenced in the repository (`[Unknown]` — do not invent Figma links).

---

## 1. Visual Language & Styling Stack [Verified]

- **Primary Framework:** **Tailwind CSS v4** (`@tailwindcss/vite ^4.2.0`) loaded via `@import "tailwindcss";` inside [client/src/App.css](file:///home/arivu/groupManagementPortal/client/src/App.css) *(Note: `client/src/index.css` imported by `main.jsx` is 0 bytes).*
- **Iconography:** **Material Icons Rounded / Outlined** (`@mui/icons-material ^7.3.8`), partially centralized in [client/src/assets/Icons.jsx](file:///home/arivu/groupManagementPortal/client/src/assets/Icons.jsx).
- **MUI Core Unused:** `@mui/material` (`^7.3.8`) and `@emotion/*` are installed in `client/package.json` but **0 files** import them. **Rule:** Never introduce `@mui/material` components (Buttons, Dialogs, TextFields) in new UI; build strictly with Tailwind v4 and existing UI primitives.
- **Brand Identity:** Violet/purple primary accent (`--brand-600: #7148e7`) over neutral `slate` surfaces (`#f8fafc` light canvas, `#020617` dark canvas).
- **Theme Modes:** `light`, `dark`, and `system` (default `system`), persisted in `localStorage["gmp-theme-mode"]`, toggled via [ThemeModeControl.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/theme/ThemeModeControl.jsx), and applied via `[data-theme="dark"]` on `<html>`.

---

## 2. Mandatory Rules for AI-Generated UI [Verified + Proposed]

1. **Always reuse existing primitives** (`Card`, `StatusBadge`, `TabsNav`, `AdminWorkspaceHero` / `WorkspacePageHeader`, `AdminFilterBar` / `WorkspaceFilterBar`, `AdminPaginationBar`, `AdminFormModal`, `AdminMobileCardList`). Never reinvent cards, badges, tabs, pagination bars, or filter bars.
2. **Use `brand-*` Tailwind utilities (`bg-brand-600`, `text-brand-700`, `border-brand-600`)** instead of hardcoded legacy blue hexes (`#1754cf`, `#0f6cbd`, `#3211d4`) or `bg-blue-*` aliases.
3. **Write explicit `dark:` variants on every new component** (`bg-white dark:bg-slate-900`, `border-slate-200 dark:border-slate-800`, `text-slate-900 dark:text-slate-100`). Do not rely on `App.css`'s legacy `!important` attribute-selector overrides when authoring new code.
4. **Preserve layout geometry:** Fixed `h-16` (64px) top header + `220px` collapsible left sidebar (`AdminLayout` / `StudentLayout`).
5. **Handle all 4 UI states consistently:** Loading, Empty, Error, and Populated states (see [interaction-patterns.md](./interaction-patterns.md)).
6. **Desktop table + Mobile cards pattern:** Management pages render a desktop table (`hidden lg:block`) alongside responsive mobile cards (`lg:hidden`) using `AdminMobileCards` or domain `*MobileCards.jsx`.
7. **Font consistency:** Use the global `Inter` font stack (`client/index.html`). Do not add custom font families (like the isolated `Georgia` override in `GroupForm.jsx:214`).
8. **Avoid unnecessary re-renders:** Debounce search inputs (`useDebouncedValue`, 250ms), paginate large client lists (`useClientPagination`, default 30 rows), and lazy-load pages with `React.lazy`.
