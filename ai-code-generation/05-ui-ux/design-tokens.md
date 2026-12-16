# Design Tokens

> **Source of Truth:** [client/src/App.css](file:///home/arivu/groupManagementPortal/client/src/App.css) and [client/index.html](file:///home/arivu/groupManagementPortal/client/index.html).

---

## 1. Brand Color Scale (`@theme` in `App.css`) [Verified]

| Token | Hex Value | Primary Usage |
| --- | --- | --- |
| `--color-brand-50` / `--brand-50` | `#f6f3ff` | Active sidebar item tint, subtle hero background |
| `--color-brand-100` / `--brand-100` | `#eee8ff` | Active tab/badge background |
| `--color-brand-200` / `--brand-200` | `#ddd2ff` | Subtle brand borders |
| `--color-brand-300` / `--brand-300` | `#c2aeff` | Dark-mode active text (`dark:text-brand-300`) |
| `--color-brand-400` / `--brand-400` | `#a07dff` | Dark-mode active icons/borders (`dark:text-brand-400`) |
| `--color-brand-500` / `--brand-500` | `#855dff` | Hover/accent highlights |
| `--color-brand-600` / `--brand-600` | `#7148e7` | **Primary brand CTA, active indicator bar, focus rings** (`--brand-rgb: 113 72 231`) |
| `--color-brand-700` / `--brand-700` | `#6037d2` | Primary hover state, active nav text (`text-brand-700`) |
| `--color-brand-800` / `--brand-800` | `#4d2cac` | Deep accent |
| `--color-brand-900` / `--brand-900` | `#341d73` | Dark-mode badge tint |
| `--color-brand-950` / `--brand-950` | `#211149` | Dark-mode active surface tint |

Alpha helpers defined in `:root`: `--brand-05`, `--brand-06`, `--brand-08`, `--brand-10`, `--brand-12`, `--brand-15`, `--brand-20`, `--brand-22`, `--brand-35`, `--brand-60`.

> **Legacy Palette Remapping Note [Verified]:** `App.css` maps Tailwind's `--color-blue-*`, `--color-indigo-*`, `--color-sky-*`, `--color-cyan-*`, `--color-violet-*`, `--color-purple-*`, and `--color-fuchsia-*` scales to `--brand-*`, and remaps legacy hex literals (`#1754cf`, `#3211d4`, `#0f6cbd`, `#154ab4`) via `!important` selectors. **Do not use those legacy hexes or rely on `blue-*` aliasing in new code** — use `brand-*` directly.

---

## 2. Semantic Surface, Text & Status Tokens [Verified]

| Token Group | Light Mode (`:root`) | Dark Mode (`:root[data-theme="dark"]`) |
| --- | --- | --- |
| **Canvas (`--theme-canvas-rgb`)** | `248 250 252` (`#f8fafc` / `slate-50`) | `2 6 23` (`#020617` / `slate-950`) |
| **Surface (`--theme-surface-rgb`)** | `255 255 255` (`#ffffff`) | `15 23 42` (`#0f172a` / `slate-900`) |
| **Muted Surface (`--theme-surface-muted-rgb`)** | `241 245 249` (`slate-100`) | `30 41 59` (`slate-800`) |
| **Strong Text (`--theme-text-strong`)** | `#0f172a` (`slate-900`) | `#f8fafc` (`slate-50`) |
| **Default Text (`--theme-text-default`)** | `#334155` (`slate-700`) | `#cbd5e1` (`slate-300`) |
| **Subtle Text (`--theme-text-subtle`)** | `#64748b` (`slate-500`) | `#64748b` (`slate-500`) |
| **Border (`--theme-border-rgb`)** | `226 232 240` (`slate-200`) | `51 65 85` (`slate-700`) |
| **Success (`emerald`)** | Text `#047857`, Surface `236 253 245` | Text `#a7f3d0`, Surface `6 47 41` |
| **Warning (`amber`)** | Text `#b45309`, Surface `255 251 235` | Text `#fde68a`, Surface `69 26 3` |
| **Danger (`red` / `rose`)** | Text `#b91c1c` / `#be123c` | Text `#fecaca` / `#fbcfe8` |

---

## 3. Typography, Spacing, Radii & Z-Index [Verified]

- **Font Family:** `Inter` (loaded from Google Fonts weights `300..900` in `client/index.html`).
- **Typography Scale Observed Across Shared Primitives:**
  - Page Hero Title: `text-2xl font-bold tracking-tight` (24px)
  - Hero Eyebrow: `text-[11px] font-bold uppercase tracking-[0.24em]`
  - Section / Card Title: `text-base font-bold` (16px)
  - Body / Nav Item: `text-sm font-medium` (14px)
  - Filter / Table Cell / Compact Copy: `text-[13px]` or `text-xs` (12px)
  - Badge / Micro-label: `text-[10px]` or `text-[11px] font-bold uppercase`
- **Border Radii:** Cards & pagination containers `rounded-2xl`; filter bars & tab containers `rounded-xl`; buttons, inputs & pill tabs `rounded-lg`; status badges, avatars & pagination pills `rounded-full`; sidebar links `rounded-none` (edge-to-edge with `3px` right indicator bar).
- **Spacing & Layout Constants:**
  - Header height: `h-16` (`64px`)
  - Sidebar width: `SIDEBAR_W = 220` (`220px`)
  - Card default padding: `p-5 md:p-6` (`20px` / `24px`); Hero padding: `p-4 md:p-5`
  - Standard page wrapper spacing: `space-y-6 p-4 md:p-6` (with `max-w-7xl mx-auto` or full-width inside `<main>`)
- **Z-Index Layers:**
  - Mobile sidebar backdrop: `z-40`
  - Sticky header & mobile drawer: `z-50`
  - Modals (`AdminFormModal`): `z-[120]`
