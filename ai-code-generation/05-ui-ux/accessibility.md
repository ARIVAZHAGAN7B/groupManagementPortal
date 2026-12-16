# Accessibility Standards

> **Status:** Existing accessibility patterns are **Verified** from source; remediation rules are **Proposed**.

---

## 1. Existing Accessibility Practices [Verified]

- **Keyboard Modal Dismissal:** `AdminFormModal.jsx` binds `Escape` keydown listener to close open modals (when not `busy`).
- **Screen-Reader Labels on Icon/Overlay Buttons:**
  - `adminLayout.jsx:34`, `studentLayout.jsx:29`: `aria-label="Close navigation menu"` on backdrop button.
  - `AdminFormModal.jsx:30`: `aria-label="Close form dialog"`.
  - `AdminFilterControls.jsx:52`: `aria-label="Search"` on search input.
  - `sideBar.jsx:178`: `aria-expanded={sectionIsOpen}` on collapsible accordion buttons.
  - `AdminPaginationBar.jsx:71`: `aria-pressed={selected}` on page-size toggle buttons.
  - `StatusBadge.jsx:108`: `aria-hidden="true"` on decorative status dot.
- **Explicit Button Types:** Interactive `<button>` elements generally specify `type="button"` to prevent accidental form submission.

---

## 2. Accessibility Gaps Observed in Existing Code [Verified]

- **Missing Focus Trap & ARIA Dialog Attributes:** `AdminFormModal.jsx` and `adminHeader.jsx` (`NotificationModal`) do not include `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, or focus trapping/restoration.
- **Decorative Clickable `<div>`s / Non-Semantic Controls:** `Card.jsx` accepts an `onClick` prop on a `<div>` without keyboard `onKeyDown`/`role="button"` handling.
- **Form Label Association:** Several forms and filter selects rely on `placeholder` text rather than explicit `<label htmlFor="...">` or `aria-label` (e.g., `AdminFilterSelect` has no default `aria-label`).
- **Color Contrast Risk:** Custom dark-mode overrides and subtle text tokens (`--theme-text-faint: #475569` on `#0f172a` dark surface) should not be used for essential readable copy.

---

## 3. Mandatory Accessibility Rules for New UI [Proposed]

1. Every modal MUST include `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` dismissal, and return focus to the trigger where practical.
2. Never attach `onClick` to a `<div>` or `<span>` — use `<button type="button">` or `<Link>`/`<NavLink>`.
3. Every `<input>`, `<select>`, and `<textarea>` MUST have either a visible `<label htmlFor>` or an `aria-label`.
4. Icon-only buttons (bell, theme toggle, close, edit, delete) MUST have `aria-label` and visible focus rings (`focus-visible:outline-2 focus-visible:outline-brand-600`).
5. Decorative icons (`@mui/icons-material`, status dots, blur orbs) MUST carry `aria-hidden="true"`.
6. Maintain WCAG AA contrast (`>= 4.5:1` for normal text) across both light (`slate-50`/`white`) and dark (`slate-950`/`slate-900`) modes.
