# Interaction Patterns (Forms, Tables, Modals, Notifications & States)

> **Source of Truth:** `client/src/shared/components/`, `client/src/admin/components/`, `client/src/hooks/`, `client/src/shared/constants/pagination.js`.

---

## 1. Standard UI States [Verified + Proposed]

Every data-driven page or section MUST explicitly handle all four states:

| State | Current Verified Pattern | Rule for New UI |
| --- | --- | --- |
| **Loading** | Route suspense uses `RouteFallback` (`"Loading page..."` in `adminRoutes.jsx` / `studentRoutes.jsx`). Pages show local loading skeletons/spinners or disable action buttons (`"Saving..."`, `disabled:opacity-70`). | Show non-blocking skeleton/loading feedback on initial fetch; disable submit buttons and prevent duplicate clicks during mutations (`busy` state). |
| **Empty** | `AdminMobileEmptyState`, `AdminPaginationBar` returns `null` when `totalCount <= 0`, tables render centered empty message rows. | Always provide a clear empty state message (distinguishing "no records exist" vs "no results match active filters" with a Reset Filters button). |
| **Error** | Inline alert banners (`border-rose-200 bg-rose-50 text-rose-700 dark:...`) extracting `err?.response?.data?.message \|\| err?.response?.data?.error \|\| err?.message`. | Display recoverable inline error alerts with a Retry action; never fail silently. |
| **Success Feedback** | Inline success/status banners (`ChangeDayManagementStatusBanner`, form feedback banners) + realtime list refresh (`useRealtimeEvents`). | Provide immediate inline confirmation banner or state update; Note: **No global toast library (`react-toastify` / `sonner`) is installed** — do not introduce one without approval. |

---

## 2. Component Interaction Conventions [Verified]

- **Tables & Pagination:**
  - Client-side pagination uses `useClientPagination` (`DEFAULT_PAGE_SIZE = 30`, `PAGE_SIZE_OPTIONS = [30, 50, 100]` from `client/src/shared/constants/pagination.js`) paired with `AdminPaginationBar`.
  - Server-paginated tables (`auditLogs.jsx`, `studentManagement.jsx`) pass `page`, `limit`, and debounced `q` (`useDebouncedValue`, 250ms) to backend APIs.
- **Filters:**
  - Use `AdminFilterBar` + `AdminSearchField` + `AdminFilterSelect` (Admin) or `WorkspaceFilterBar` (Student/Shared).
  - Note: `AdminSearchField` and `WorkspaceInlineSearchField` automatically strip leading `"Search "` / `"Search by "` from placeholders (`normalizeSearchPlaceholder`).
- **Modals:**
  - Wrap forms in `AdminFormModal` (`open`, `onClose`, `busy`). Lock backdrop/Escape closing while `busy === true`.
  - Destructive or approval decisions requiring a reason (`joinRequest`, `leadershipRequest`, `groupTierRequest`, `membership` removal) MUST validate non-empty reason (min 3 chars for request decisions) before submitting.
- **Realtime Updates:**
  - Subscribe to `REALTIME_EVENTS.*` via `useRealtimeEvents` wrapped with `useDebouncedCallback(..., 250)` (as in `admin/components/ui/sideBar.jsx:115-132`) to coalesce bursts of events into a single refetch.
- **Dropdowns & Selectors:**
  - Native `<select>` styled with `appearance-none pr-9` + `KeyboardArrowDownRoundedIcon` (`AdminFilterSelect`, `WorkspaceInlineSelectField`). Do not pull in heavy external select libraries.
