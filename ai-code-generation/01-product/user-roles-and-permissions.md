# User Roles and Permissions

> **Source of Truth:** [server/middlewares/auth.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/auth.middleware.js), [server/middlewares/role.middleware.js](file:///home/arivu/groupManagementPortal/server/middlewares/role.middleware.js), [server/routes/](file:///home/arivu/groupManagementPortal/server/routes/), and `server/modules/*/*.routes.js`.

---

## 1. Role Model Overview [Verified]

There are **two distinct role dimensions** in the database and application:

1. **Account Role (`users.role` in JWT `req.user.role`):**
   - `STUDENT` — Standard student account (all students registered via `/api/register/student`, `/api/register/seed`, or `seedAll.js` have `users.role = 'STUDENT'`).
   - `CAPTAIN` — Referenced in `auth.controller.js` (`listDemoAccounts`), `role.middleware.js` route guards, and frontend `useAuth`. **Important:** No registration endpoint creates a user with `users.role = 'CAPTAIN'`; captains are `STUDENT` users holding `memberships.role = 'CAPTAIN'` or `team_membership.role = 'CAPTAIN'`.
   - `ADMIN` — Administrative account (linked to `admins` table).
   - `SYSTEM_ADMIN` — Top-level administrative account (linked to `admins` table).

2. **Contextual Membership Roles (per group or team):**
   - **Student Group (`memberships.role` ENUM):** `CAPTAIN`, `VICE_CAPTAIN`, `STRATEGIST`, `MANAGER`, `MEMBER`.
   - **Team / Event Group (`team_membership.role` VARCHAR(50)):** `CAPTAIN`, `VICE_CAPTAIN`, `MEMBER` (and arbitrary strings if admin-assigned).

---

## 2. Permission Matrix by Module & Action [Verified]

| Capability / Endpoint Group | `STUDENT` | `STUDENT` + Group/Team `CAPTAIN` | `ADMIN` | `SYSTEM_ADMIN` | Source Reference |
| --- | --- | --- | --- | --- | --- |
| Login / Demo Accounts | Public | Public | Public | Public | [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js) |
| Register Student / Admin | No | No | Yes | Yes | [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js) |
| Bulk Seed Students (`POST /api/register/seed`) | No | No | **Yes** | **No** (403) | [register.routes.js#L26-L32](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js#L26-L32) |
| View Groups / Teams / Hubs / Sections / Events / Phases | Yes | Yes | Yes | Yes | Module `*.routes.js` |
| Create Group (`POST /api/groups`) | Policy-gated (`allow_student_group_creation`) | Policy-gated | Yes | Yes | [group.controller.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.controller.js) |
| Update / Activate / Freeze / Delete Group | No | No | Yes | Yes | [group.routes.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.routes.js) |
| Group Application Settings (`PUT /api/groups/:id/application-settings`) | No (403 in service) | Active `CAPTAIN` of that group (if route allowed; Note: route checks `"CAPTAIN"`, so `STUDENT`-JWT captains get 403!) | Yes | Yes | [group.routes.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.routes.js), [group.service.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.service.js) |
| Switch Group (`POST /api/groups/switch`) | Yes | Yes | No | No | [group.routes.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.routes.js) |
| Direct Join / Leave Group (`POST /api/membership/join`, `/leave`) | Yes | Yes | No | No | [membership.routes.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.routes.js) |
| Update Member Role (`PUT /api/membership/:id/role`) | No (service rejects) | Active `CAPTAIN` of same group | Yes | Yes | [membership.service.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.service.js) |
| Remove Member (`DELETE /api/membership/:id`) | No | Active `CAPTAIN` of group (subject to Change Day; cannot remove self) | Yes (bypasses Change Day) | Yes (bypasses Change Day) | [membership.service.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.service.js) |
| Update Member Rank (`PUT /api/membership/:id/rank`) | No (service rejects) | No (service rejects) | Yes | Yes | [membership.service.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.service.js) |
| Configure Group Rank Rules (`PUT /api/membership/group/:id/rank-rules`) | No | Active `CAPTAIN` of group (if `users.role='CAPTAIN'`; route lacks `'STUDENT'`) | Yes | Yes | [membership.routes.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.routes.js) |
| Apply / Decide Join Request (`/api/join-requests/*`) | Apply: Yes; Decide: No | Apply: Yes; Decide: Active `CAPTAIN` of group (`MEMBER` only) | Decide: Yes (any role) | Decide: Yes (any role) | [joinRequest.service.js](file:///home/arivu/groupManagementPortal/server/modules/joinRequest/joinRequest.service.js) |
| Apply / Decide Leadership Request (`/api/leadership-requests/*`) | Apply: Yes; Decide: No | Apply: Yes (if currently `MEMBER`); Decide: No | Decide: Yes | Decide: Yes | [leadershipRequest.service.js](file:///home/arivu/groupManagementPortal/server/modules/leadershipRequest/leadershipRequest.service.js) |
| Apply / Decide Group Tier Request (`/api/group-tier-requests/*`) | No (service rejects) | Apply: Active `CAPTAIN` of group; `GET /my` requires `users.role='CAPTAIN'`! | Apply & Decide: Yes | Apply & Decide: Yes | [groupTierRequest.routes.js](file:///home/arivu/groupManagementPortal/server/modules/groupTierRequest/groupTierRequest.routes.js) |
| Phase Tier Change Preview & Apply (`/api/team-change-tier/*`, `/api/group-tier-change/*`) | No | No | Yes | Yes | [teamChangeTier.routes.js](file:///home/arivu/groupManagementPortal/server/modules/teamChangeTier/teamChangeTier.routes.js) |
| Phase CRUD, Targets, Change Day, Settings | No | No | Yes | Yes | [phase.routes.js](file:///home/arivu/groupManagementPortal/server/modules/phase/phase.routes.js) |
| Base Points Write, Phase Evaluate, Eligibility Overrides | No | No | Yes | Yes | [eligibility.routes.js](file:///home/arivu/groupManagementPortal/server/modules/eligibility/eligibility.routes.js) |
| Group Points & Activity Points Write Logs | No | No | Yes | Yes | [groupPoint.routes.js](file:///home/arivu/groupManagementPortal/server/modules/groupPoint/groupPoint.routes.js), [activityPointsWrite.routes.js](file:///home/arivu/groupManagementPortal/server/modules/activityPointsWrite/activityPointsWrite.routes.js) |
| Event CRUD, Round Progress, Team/Hub/Section Admin CRUD, Team Targets | No | No | Yes | Yes | [event.routes.js](file:///home/arivu/groupManagementPortal/server/modules/event/event.routes.js), [team.routes.js](file:///home/arivu/groupManagementPortal/server/modules/team/team.routes.js) |
| Create Event Group, Register Individually, Invite/Respond | Yes | Yes | No | No | [team.routes.js](file:///home/arivu/groupManagementPortal/server/modules/team/team.routes.js), [eventTeamInvitation.routes.js](file:///home/arivu/groupManagementPortal/server/modules/eventTeamInvitation/eventTeamInvitation.routes.js) |
| Event Join Request Decision (`PUT /api/event-join-requests/:id/decision`) | No | Active team `CAPTAIN` (`VICE_CAPTAIN`/`MEMBER` only) | Yes (incl. `CAPTAIN`) | Yes (incl. `CAPTAIN`) | [eventJoinRequest.service.js](file:///home/arivu/groupManagementPortal/server/modules/eventJoinRequest/eventJoinRequest.service.js) |
| Submit On-Duty (OD) Request (`POST /api/on-duty/team/:teamId/apply`) | No | Team `CAPTAIN` or `VICE_CAPTAIN` | No | No | [onDuty.service.js](file:///home/arivu/groupManagementPortal/server/modules/onDuty/onDuty.service.js) |
| Review OD Request (`PUT /api/on-duty/:id/review`) | No | No | Yes | Yes | [onDuty.routes.js](file:///home/arivu/groupManagementPortal/server/modules/onDuty/onDuty.routes.js) |
| System Config, Holidays, Audit Logs, System Metrics | No | No | Yes | Yes | [systemConfig.routes.js](file:///home/arivu/groupManagementPortal/server/modules/systemConfig/systemConfig.routes.js), [audit.routes.js](file:///home/arivu/groupManagementPortal/server/modules/audit/audit.routes.js) |
| Support Chat / Suggestions / My Tickets | Yes | Yes | Yes | Yes | [support.routes.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.routes.js) |
| Support Triage Queue (`GET /tickets`, `PATCH /tickets/:id`) | No | No | Yes | Yes | [support.routes.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.routes.js) |

---

## 3. Identified Authorization & Role Consistency Gaps [Verified]

1. **`STUDENT` vs `CAPTAIN` JWT Role Split `[NEEDS DEVELOPER DECISION]`:**
   - Students hold `users.role = 'STUDENT'` while acting as group/team captains via `memberships.role = 'CAPTAIN'` or `team_membership.role = 'CAPTAIN'`.
   - Routes that only pass `authorize("CAPTAIN", "ADMIN", "SYSTEM_ADMIN")` (without `"STUDENT"`) block real student captains (`PUT /api/groups/:id/application-settings`, `PUT /api/membership/group/:groupId/rank-rules`, `GET /api/group-tier-requests/my`).
   - Conversely, if a user ever has `users.role = 'CAPTAIN'`, `server/getProfiles.js` omits `studentId` and `support.service.js` treats them as non-student!
   - **Decision Required:** Standardize on `users.role = 'STUDENT'` + contextual `memberships.role` / `team_membership.role` checks in services, or migrate captain accounts to `users.role = 'CAPTAIN'`.
2. **`ADMIN` vs `SYSTEM_ADMIN` on Bulk Seeding `[NEEDS DEVELOPER DECISION]`:**
   - `POST /api/register/seed` authorizes only `"ADMIN"` (`register.routes.js:29`), excluding `"SYSTEM_ADMIN"`, unlike every other admin endpoint.
3. **Over-broad Student Read Endpoints [Verified]:**
   - `GET /api/eligibility/base-points/:student_id`, `GET /api/eligibility/phases/:phase_id/individual`, and `GET /api/eligibility/phases/:phase_id/group` allow `CAPTAIN` without verifying group ownership; `GET /api/teams/:id/memberships` allows any `STUDENT` to read emails/departments/years of any team's members.
4. **Unprotected Static Proofs [Verified]:**
   - `GET /uploads/*` in `server/app.js` has no `authenticate` middleware.
