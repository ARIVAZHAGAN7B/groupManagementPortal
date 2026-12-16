# Product Overview

> **Confidence Legend:**
> - **Verified:** Directly confirmed from source code, SQL schemas, or configuration files.
> - **Inferred:** Strongly suggested by implementation patterns across multiple modules.
> - **Proposed:** Recommended future engineering or product addition.
> - **Unknown / `[NEEDS DEVELOPER DECISION]`:** Requires human confirmation before coding.

---

## 1. Product Purpose [Verified]

**GM Portal (Group Management Portal)** is a full-stack academic operations and student-lifecycle platform for managing student groups (`sgroup`), memberships (`memberships`), operational phases (`phases`), base & group activity points (`base_points`, `group_points`), eligibility & multiplier evaluations (`individual_eligibility`, `group_eligibility`), technical hubs (`hubs`), regular & event teams (`teams`), competitive events (`events`, `event_rounds`), multi-tier On-Duty (`on_duty_requests`) approvals, leadership & tier-change workflows, audit trails (`audit_logs`), and AI-assisted query triage (`support_triage_tickets`).

**Source references:**
- Repository overview: [README.md](file:///home/arivu/groupManagementPortal/README.md)
- Backend entry & module mounts: [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js)
- Frontend entry & role routing: [client/src/App.jsx](file:///home/arivu/groupManagementPortal/client/src/App.jsx)

---

## 2. Target Users & Personas [Verified]

| Persona | Auth `users.role` | Domain Context | Primary Workspace |
| --- | --- | --- | --- |
| **Student** | `STUDENT` | Joins a student group, participates in hubs/teams/events, earns base & group points, views eligibility & leaderboards, submits OD/join/leadership requests, uses AI support. | [studentRoutes.jsx](file:///home/arivu/groupManagementPortal/client/src/students/studentRoutes.jsx) |
| **Group Captain** | `STUDENT` (with `memberships.role = 'CAPTAIN'`) or `CAPTAIN` | Manages group application settings, approves/rejects group join requests, configures group rank rules, applies for group tier changes, leads event teams and submits OD requests. | [studentRoutes.jsx](file:///home/arivu/groupManagementPortal/client/src/students/studentRoutes.jsx) |
| **Event Team Vice Captain** | `STUDENT` (with `team_membership.role = 'VICE_CAPTAIN'`) | Authorized alongside team Captain to submit On-Duty (OD) requests for offline event rounds (`server/modules/onDuty/onDuty.service.js`). | [onDuty.service.js](file:///home/arivu/groupManagementPortal/server/modules/onDuty/onDuty.service.js) |
| **Admin** | `ADMIN` | Full operational administration across groups, memberships, phases, eligibility, base points, events, hubs, teams, OD approvals, policy/holidays, audit logs, and support triage. | [adminRoutes.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/adminRoutes.jsx) |
| **System Admin** | `SYSTEM_ADMIN` | Equivalent to `ADMIN` across almost all routes; Note: `POST /api/register/seed` authorizes `"ADMIN"` only (`server/routes/register.routes.js`). | [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js) |

> **Important Role Caveat [Verified]:** Seeded and registered students have `users.role = 'STUDENT'` (`server/controllers/register.controller.js`) and hold leadership roles such as `CAPTAIN` inside `memberships.role` or `team_membership.role`. However, `auth.controller.js`, `support.service.js`, and several route `authorize(...)` checks also reference a `'CAPTAIN'` user role string inconsistently. See [user-roles-and-permissions.md](./user-roles-and-permissions.md).

---

## 3. Core Capabilities & Feature Map [Verified]

| Domain Area | Core Features | Backend Module(s) | Primary UI Pages |
| --- | --- | --- | --- |
| **Authentication & Users** | Cookie-JWT login, demo account listing, session expiry, student/admin registration, bulk student seeding. | `auth`, `register`, `getProfiles` | [LoginPage.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/pages/LoginPage.jsx), [studentManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/studentManagement.jsx) |
| **Groups & Tiers** | Group CRUD, `D/C/B/A` tiers, `ACTIVE/INACTIVE/FROZEN/ARCHIVED` lifecycle, vacancy & application settings, group switching, tier change requests, end-of-phase tier change preview/apply. | `group`, `groupTierRequest`, `groupTierChange`, `teamChangeTier` | [GroupManagementPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/groups/GroupManagementPage.jsx), [allGroups.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/allGroups.jsx), [myGroup.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/myGroup.jsx) |
| **Memberships, Leadership & Ranks** | Direct join / join-request apply & decision, Change-Day leave, rejoin deadline enforcement, incubation period, 4 leadership roles (`CAPTAIN`, `VICE_CAPTAIN`, `STRATEGIST`, `MANAGER`), 5-phase `group_rank` review (`LOYALTY`, `CONTRIBUTION`, `RELIABILITY`) & manual overrides. | `membership`, `joinRequest`, `leadershipRequest` | [membershipManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/membershipManagement.jsx), [leadershipRequestManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/leadershipRequestManagement.jsx), [teamRequests.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/teamRequests.jsx) |
| **Phases & Scheduling** | Phase creation, working-day calculation excluding weekends/holidays, Change-Day updates, phase targets (`D..A` + individual) & recommended targets, automated `phaseEndScheduler` & `phaseFinalization.cron`. | `phase`, `jobs/phaseEndScheduler`, `jobs/phaseFinalization.cron` | [phaseConfiguration.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/phaseConfiguration.jsx), [phaseHistory.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/phaseHistory.jsx), [changeDayManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/changeDayManagement.tsx) |
| **Points & Eligibility** | Base points recording + dual-write to `group_points`, phase eligibility evaluation, admin overrides, multiplier bonus points (`1.2x` ind / `1.1x–1.4x` group), student & group leaderboards, student overview & dashboard summary, activity points sync log. | `eligibility`, `groupPoint`, `activityPointsWrite` | [eligibilityManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/eligibilityManagement.jsx), [basePointsManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/basePointsManagement.jsx), [leaderboard.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/leaderboard.jsx), [eligibilityHistory.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/eligibilityHistory.jsx) |
| **Teams, Hubs & Sections** | Regular teams (`TEAM`), sections (`SECTION`), technical hubs (`HUB` with `PROMINENT/MEDIUM/LOW` priority caps of 2 each), team target member counts. | `team`, `hub`, `section`, `teamTarget` | [teamManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/teamManagement.tsx), [hubManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/hubManagement.tsx), [teams.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/teams.jsx), [hubs.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/hubs.jsx) |
| **Events, Event Groups & Invitations** | Events & multi-round schedules (`ONLINE`/`OFFLINE`, `od_proof_required`), hub access restrictions (`event_hub_access`), `TEAM` vs `INDIVIDUAL` registration, event-group creation, student candidate search, team invitations, event join requests, round-cleared tracking. | `event`, `team` (`/api/event-groups`), `eventJoinRequest`, `eventTeamInvitation` | [eventManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/eventManagement.tsx), [events.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/events.jsx), [eventGroups.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/eventGroups.jsx) |
| **On-Duty (OD) Workflow** | Student Captain/Vice-Captain OD requests for offline event rounds with base64 proof upload (PDF/JPG/PNG/WEBP <= 5 MB); 3-tier status tracking (`faculty_status`, `hod_status`, `admin_status`); automatic `teams.rounds_cleared` progression on admin approval. | `onDuty` | [onDutyEventManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/onDutyEventManagement.jsx), [onDutyManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/onDutyManagement.jsx), [onDuty.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/onDuty.jsx) |
| **System Config, Audit & Metrics** | Operational policy (`min_group_members`, `max_group_members`, `incubation_duration_days`, etc.), holiday calendar, audit log search/filtering, DB pool & Socket.IO health metrics. | `systemConfig`, `audit`, `systemMetrics` | [incubationConfiguration.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/incubationConfiguration.tsx), [holidayManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/holidayManagement.jsx), [auditLogs.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/auditLogs.jsx), [adminDashboard.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/adminDashboard.jsx) |
| **AI Support & Triage** | Context-aware AI assistant powered by Google Gemini (`@google/genai`) with deterministic DB fallback, automatic escalation into `support_triage_tickets`, 24h ticket deduplication, and admin triage queue management. | `support` | [SupportPage.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/pages/SupportPage.jsx), [SupportChatWidget.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/support/SupportChatWidget.jsx), [supportTriageQueue.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/supportTriageQueue.jsx) |

---

## 4. Implementation Status vs. Legacy Documentation [Verified]

Cross-checking existing docs under `docs/` against the actual source code revealed several discrepancies:

1. **Implemented & Verified:** Clustered Node backend (`server/cluster.js`), Redis/memory caching (`server/utils/cacheService.js`), 4-tier rate limiting (`server/middlewares/rateLimit.middleware.js`), Socket.IO rooms (`server/realtime/socket.js`), Gemini AI support & triage queue (`server/modules/support/`), Jest + Supertest backend tests (`server/__tests__/`). (Older `docs/group-management-portal-project-report.md` wrongly states no backend tests exist.)
2. **Implemented in Backend, No Frontend UI / Service Wrapper:**
   - `section` module (`/api/sections`) has full backend CRUD & membership endpoints but no client service or UI pages.
   - `groupPoint` (`POST /api/group-points`) and `activityPointsWrite` (`GET /api/activity-points-write/logs`) have no client UI or service wrappers.
   - `POST /api/groups/switch` and `PUT /api/groups/:id/application-settings` have no callers in `client/src/service/groups.api.js` (note: `leaveGroup` + join is used instead of `/switch`, and `/application-settings` has no UI wrapper).
   - `POST /api/eligibility/phases/:phase_id/evaluate` is triggered via phase finalization / `teamChangeTier` backfill, with no direct client service wrapper.
3. **Documented Differently from Actual Implementation:**
   - `docs/OD-APPROVAL-MANAGEMENT-GUIDE.md` claims Faculty must approve before HOD; actual `onDuty.service.js` only enforces both Faculty and HOD `APPROVED` before `admin_status = 'APPROVED'`.
   - `docs/OD-IMPLEMENTATION-DETAILS.md` claims zero N+1 queries; actual `getEventsWithOdDetails()` runs 2 queries per event inside `events.map(...)`.
   - `server/modules/event/eventHubEligibility.service.js` computes the 2-2-2 hub priority quota (`hubRules.js`) during event participation checks, but explicitly sets `bypassed: !snapshot.satisfied` without throwing — quota enforcement for events is currently bypassed (`[NEEDS DEVELOPER DECISION]`).
