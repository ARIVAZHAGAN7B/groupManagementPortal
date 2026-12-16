# Component Guidelines & Reusable Catalog

All components listed below are **Verified** at their exact file paths. AI agents MUST reuse these before creating new UI elements.

---

## 1. Shared Primitives (`client/src/shared/components/`) [Verified]

| Component | Path | Key Props / API | When to Use |
| --- | --- | --- | --- |
| `Card`, `CardHeader` | [Card.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/ui/Card.jsx) | `variant`: `default \| elevated \| subtle`, `padding`, `title`, `subtitle`, `action` | All panel/section containers. Uses explicit `dark:` classes. |
| `StatusBadge` | [StatusBadge.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/ui/StatusBadge.jsx) | `status` (`ACTIVE`, `APPROVED`, `ELIGIBLE`, `PENDING`, `IN_PROGRESS`, `EXPIRING`, `REJECTED`, `INELIGIBLE`, `EXPIRED`, `INACTIVE`, `INFO`, `TIER`), `label`, `size` (`sm \| md`), `withDot` | All status pills across tables, cards, and headers. |
| `TabsNav` | [TabsNav.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/ui/TabsNav.jsx) | `tabs: [{ id, label, count, icon }]`, `activeTab`, `onChange`, `variant` (`pill \| line`) | Tab switching inside dashboards, details, and request centers. |
| `WorkspacePageHeader`, `WorkspacePageHeaderActionButton` | [WorkspacePageHeader.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/WorkspacePageHeader.jsx) | `eyebrow`, `title`, `description`, `actions` | Student/shared page hero banners. |
| `WorkspaceFilterBar`, `WorkspaceInline*` | [WorkspaceInlineFilters.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/WorkspaceInlineFilters.jsx) | `fields`, `hasActiveFilters`, `onReset`, `showReset` | Search + dropdown + reset filter bars in student/shared views. |
| `OnDutyFiltersPanel` | [OnDutyFiltersPanel.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/OnDutyFiltersPanel.jsx) | `filters`, `searchValue`, `onSearchChange`, `onReset`, `footer` | Filter bars on OD management pages. |
| `OnDutyStatusBadge` | [OnDutyUi.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/OnDutyUi.jsx) | `type` (`admin \| external`), `value`, `emptyLabel` | Faculty / HOD / Admin OD approval badges. |
| `LeadershipGapChips` | [LeadershipGapChips.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/LeadershipGapChips.jsx) | `roles` | Missing leadership chips (`C`, `VC`, `SRT`, `MGR`). |
| `ThemeModeControl` | [ThemeModeControl.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/theme/ThemeModeControl.jsx) | `className` | Header light/dark/system switcher. |
| `RichMarkdownRenderer` | [RichMarkdownRenderer.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/support/RichMarkdownRenderer.jsx) | `content` | Rendering AI markdown replies, tables, and code blocks. |
| `SupportChatWidget` | [SupportChatWidget.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/support/SupportChatWidget.jsx) | *(none)* | Global floating support button (mounted in `App.jsx`). |

---

## 2. Admin UI Primitives (`client/src/admin/components/ui/`) [Verified]

| Component | Path | Key Props / API |
| --- | --- | --- |
| `AdminWorkspaceHero`, `AdminWorkspaceHeroActionButton` | [AdminWorkspaceHero.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminWorkspaceHero.jsx) | `eyebrow`, `title`, `titleMeta`, `description`, `actions` |
| `AdminFilterBar`, `AdminSearchField`, `AdminFilterSelect` | [AdminFilterControls.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminFilterControls.jsx) | `value`, `onChangeValue`, `placeholder` (auto-strips `"Search "` prefix) |
| `AdminFormModal` | [AdminFormModal.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminFormModal.jsx) | `open`, `onClose`, `busy` (Escape key + backdrop click) |
| `AdminMobileCardList`, `AdminMobileCard`, `AdminMobileValueRow`, `AdminMobileEmptyState` | [AdminMobileCards.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminMobileCards.jsx) | Mobile `lg:hidden` card list layout |
| `AdminPaginationBar` | [AdminPaginationBar.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminPaginationBar.jsx) | `page`, `pageCount`, `limit`, `shownCount`, `totalCount`, `itemLabel`, `onPageChange`, `onLimitChange` |
| `AdminBadge`, `AdminMappedBadge`, `AdminStatusDotBadge`, `AdminIconActionButton`, `AdminTextActionButton` | [AdminUiPrimitives.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/AdminUiPrimitives.jsx) | Consistent table badges & icon/text row actions |

---

## 3. Domain Component Patterns & Reuse Rules [Verified]

- **Parameterized Scoped Reuse:**
  - Admin `teamManagement.tsx` & `teamMembershipManagement.jsx` accept `scope="TEAM" | "EVENT_GROUP"`.
  - Student `ScopedTeamDirectoryPage.jsx`, `ScopedTeamDetailsPage.jsx`, `ScopedTeamMembershipsPage.jsx` reuse the same UI across Teams and Event Groups.
- **Directory Organization:** Each complex page splits into `<domain>.constants.js`, `*Hero.jsx`, `*Filters.jsx`, `*DesktopTable.jsx`, `*MobileCards.jsx`, and `*Modal.jsx` under `admin/components/<domain>/` or `students/components/<domain>/`.
- **Icons Registry:** Import standard domain icons from [client/src/assets/Icons.jsx](file:///home/arivu/groupManagementPortal/client/src/assets/Icons.jsx) (or `@mui/icons-material/*` directly when a specific Material Rounded/Outlined icon is missing from `Icons.jsx`).
- **Component Debt to Avoid Copying:** Several older primitives (`AdminWorkspaceHero`, `AdminFilterControls`, `AdminPaginationBar`, `AdminMobileCards`, `WorkspacePageHeader`, `WorkspaceInlineFilters`) omit `dark:` classes and rely on `App.css` overrides. When creating new components or updating these, always write explicit `dark:` classes.
