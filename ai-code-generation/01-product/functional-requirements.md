# Functional Requirements

All requirements below are derived from verified source code across `server/modules/`, `server/controllers/`, `client/src/admin/`, and `client/src/students/`. Each feature includes all 12 specification dimensions required for AI-assisted implementation.

---

## FR-01: Authentication & Session Management [Verified]

1. **Description:** Cookie-backed JWT authentication with login, demo account discovery, session inspection, and logout.
2. **Business Objective:** Authenticate Students and Admins securely via HTTP-only cookies without exposing JWTs to client JavaScript.
3. **User Interaction:** Users submit email/password or pick a demo account on `/login`; expired sessions redirect to `/login`.
4. **Inputs & Outputs:**
   - `POST /api/auth/login`: `{ email, password }` -> `{ message, role, userId, name, sessionExpiresAt }` + `Set-Cookie: token`.
   - `GET /api/auth/demo-accounts`: returns up to 5 active students and 5 active admins.
   - `GET /api/auth/me` & `GET /api/profile`: current user session & linked `studentId`/`adminId`.
   - `POST /api/auth/logout`: clears `token` cookie.
5. **Business Logic:** Normalizes email (`trim().toLowerCase()`), queries `users` where `status = 'ACTIVE'`, verifies password using `bcrypt.compare` (using a `DUMMY_HASH` when user is missing to prevent timing user enumeration), signs JWT with `{ userId, role, name }`.
6. **Validation Rules:** Both `email` and `password` must be non-empty strings.
7. **Failure Scenarios:** `400` missing credentials; `401` invalid credentials or inactive user; `429` rate limit exceeded (10/15m per IP+email, 40/15m per IP); `401`/`403` missing/expired token on protected endpoints.
8. **Permission Requirements:** `/login` and `/demo-accounts` are public; `/me`, `/logout`, `/api/profile` require `authenticate`.
9. **Related Frontend Components:** [LoginPage.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/pages/LoginPage.jsx), [AuthContext.jsx](file:///home/arivu/groupManagementPortal/client/src/utils/AuthContext.jsx), [api.ts](file:///home/arivu/groupManagementPortal/client/src/lib/api.ts).
10. **Related Backend Services & APIs:** [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js), [auth.controller.js](file:///home/arivu/groupManagementPortal/server/controllers/auth.controller.js), [getProfiles.js](file:///home/arivu/groupManagementPortal/server/getProfiles.js), [jwt.js](file:///home/arivu/groupManagementPortal/server/utils/jwt.js).
11. **Database Entities:** `users`, `students`, `admins`.
12. **Acceptance Criteria:** Valid credentials set HTTP-only `token` cookie and resolve `/api/auth/me`; invalid/expired tokens clear client session cache and redirect to `/login`.

---

## FR-02: User Registration & Bulk Student Seeding [Verified]

1. **Description:** Admin-only creation of individual students, individual admins, or bulk student arrays.
2. **Business Objective:** Onboard students and administrators with normalized department codes and bcrypt-hashed credentials.
3. **User Interaction:** Admins create students via Student Roster UI or API; bulk seed accepts JSON arrays.
4. **Inputs & Outputs:**
   - `POST /api/register/student`: `{ name, email, password, student_id, department, year }` -> `201`.
   - `POST /api/register/admin`: `{ name, email, password, admin_id, admin_role }` -> `201`.
   - `POST /api/register/seed`: `Array<studentPayload>` -> `201 { success, failed }`.
5. **Business Logic:** Expands department aliases via `expandDepartmentCode` ([department.service.js](file:///home/arivu/groupManagementPortal/server/utils/department.service.js)); hashes passwords with 10 bcrypt salt rounds (concurrency 4 for bulk); inserts into `users` + `students` or `admins` inside a transaction.
6. **Validation Rules:** Duplicate emails (`users`) or `student_id` (`students`) are rejected (`400` single, added to `failed[]` in bulk). Note: No Joi validation on `password` strength or `admin_role` enum in `register.routes.js`.
7. **Failure Scenarios:** `400` duplicate email / empty array; `403` insufficient role; `429` rate limit (`registerUser` 20/min, `registerSeedBulk` 5/15min); `500` DB constraint failure.
8. **Permission Requirements:** `student` & `admin`: `ADMIN`, `SYSTEM_ADMIN`. `seed`: `ADMIN` only (`register.routes.js:29`).
9. **Related Frontend Components:** [studentManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/studentManagement.jsx), [studentManagementDetail.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/studentManagementDetail.jsx).
10. **Related Backend Services & APIs:** [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js), [register.controller.js](file:///home/arivu/groupManagementPortal/server/controllers/register.controller.js).
11. **Database Entities:** `users`, `students`, `admins`.
12. **Acceptance Criteria:** Created users exist in both `users` and their profile table (`students` or `admins`) atomically; failed items in bulk seeding do not roll back valid items.

---

## FR-03: Student Group Lifecycle & Discovery [Verified]

1. **Description:** Creation, discovery, updating, activation, freezing, soft-deletion, application settings, and group switching for `sgroup`.
2. **Business Objective:** Manage student squads (`D`, `C`, `B`, `A` tiers) with capacity and leadership-driven activation rules.
3. **User Interaction:** Admins manage all groups; students discover non-frozen groups with vacancy/tier/eligibility filters and view group details.
4. **Inputs & Outputs:** `GET /api/groups`, `GET /api/groups/:id`, `POST /api/groups`, `PUT /api/groups/:id`, `PUT /api/groups/:id/application-settings`, `PUT /api/groups/:id/activate`, `PUT /api/groups/:id/freeze`, `DELETE /api/groups/:id`, `POST /api/groups/switch`.
5. **Business Logic:**
   - New groups default to `tier = 'D'`, `status = 'INACTIVE'`, `accepting_applications = true`.
   - Student group creation requires `policy.allow_student_group_creation === true`.
   - Activation requires active member count within `[min_group_members, max_group_members]` and all 4 leadership roles (`CAPTAIN`, `VICE_CAPTAIN`, `STRATEGIST`, `MANAGER`) when `require_leadership_for_activation = true`, unless `force: true` is passed by Admin.
   - `switchGroup` is allowed only on `currentPhase.change_day`, moves student from old group to target group, applies `incubation_duration_days`, and recalculates both groups' statuses.
6. **Validation Rules:** `group_code` & `group_name` required; `tier in {D,C,B,A}`; `status in {ACTIVE,INACTIVE,FROZEN,ARCHIVED}`; `joining_conditions <= 255` chars.
7. **Failure Scenarios:** `400` validation/capacity/not-change-day error; `403` student group creation disabled or non-captain editing application settings; `404` group not found.
8. **Permission Requirements:** Read: all authenticated users; Create: all roles (policy-gated for students); Application settings: Admin or active Captain of that group; Update/Activate/Freeze/Delete: `ADMIN`, `SYSTEM_ADMIN`; Switch: `STUDENT`, `CAPTAIN`.
9. **Related Frontend Components:** [GroupManagementPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/groups/GroupManagementPage.jsx), [CreateGroupPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/groups/CreateGroupPage.jsx), [EditGroupPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/groups/EditGroupPage.jsx), [GroupDetailsPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/groups/GroupDetailsPage.jsx), [allGroups.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/allGroups.jsx), [myGroup.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/myGroup.jsx).
10. **Related Backend Services & APIs:** [group.routes.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.routes.js), [group.service.js](file:///home/arivu/groupManagementPortal/server/modules/group/group.service.js), [groupSwitch.service.js](file:///home/arivu/groupManagementPortal/server/modules/group/groupSwitch.service.js), [groups.api.js](file:///home/arivu/groupManagementPortal/client/src/service/groups.api.js).
11. **Database Entities:** `sgroup`, `memberships`, `group_points`, `group_eligibility_points`, `group_eligibility`, `activity_points_write_log`.
12. **Acceptance Criteria:** `GET /api/groups` returns cached (8s TTL) group overview with computed `vacancies` and `accepting_applications`; mutations clear `groups:` cache (note: `groupSwitch.service.js` currently omits cache invalidation — tracked in [technical-debt.md](../11-project-planning/technical-debt.md)).

---

## FR-04: Group Memberships, Join Requests, Leadership Requests & 5-Phase Rank Review [Verified]

1. **Description:** Direct group join/leave, application-based join requests, leadership role requests, member rank overrides, and automated 5-phase member rank reviews.
2. **Business Objective:** Enforce group membership invariants (one active group per student, unique leadership roles, Change-Day leaving, rejoin deadline compliance, incubation tracking, and fair peer/performance ranking).
3. **User Interaction:** Students apply to groups or request leadership roles on My Group / All Groups / Request Center; Captains approve/reject join requests; Admins approve/reject leadership requests, remove members, and override ranks.
4. **Inputs & Outputs:**
   - Membership: `POST /api/membership/join/:groupId`, `POST /api/membership/leave`, `GET /api/membership/my-group`, `GET /api/membership/`, `GET /api/membership/group/:groupId`, `PUT /api/membership/:membershipId/role`, `PUT /api/membership/:membershipId/rank`, `DELETE /api/membership/:membershipId`, `GET/PUT /api/membership/group/:groupId/rank-rules`, `GET /api/membership/group/:groupId/rank-history`.
   - Join Requests: `POST /api/join-requests/apply`, `PUT /api/join-requests/:requestId/decision`, `GET /api/join-requests/group/:groupId/pending`, `GET /api/join-requests/my`.
   - Leadership Requests: `POST /api/leadership-requests/apply`, `PUT /api/leadership-requests/:requestId/decision`, `GET /api/leadership-requests/pending`, `GET /api/leadership-requests/group/:groupId/pending`, `GET /api/leadership-requests/my`, `GET /api/leadership-requests/admin/notifications`.
5. **Business Logic:** See [business-rules.md](./business-rules.md) for exact formulas on rejoin deadlines, Change Day enforcement, 5-phase rank scoring (`LOYALTY` 30 + `CONTRIBUTION` 40 + `RELIABILITY` 30), and max-2-per-rank constraints.
6. **Validation Rules:** Joi schemas on join-request apply/decision and leadership apply/decision; manual validators in `membership.validation.js` for role (`CAPTAIN|VICE_CAPTAIN|STRATEGIST|MANAGER|MEMBER`), rank (`1..5` or `AUTO`), and removal `reason` (`<= 500` chars).
7. **Failure Scenarios:** Student already in active group; group full or `FROZEN`; rejoin deadline expired; not Change Day when leaving; duplicate pending request; leadership slot already occupied; >2 members assigned to rank 1–4.
8. **Permission Requirements:** Join request approval: Admin or active Captain of group (only Admin can assign leadership `approved_role`). Leadership request decision & manual rank override: Admin only.
9. **Related Frontend Components:** [membershipManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/membershipManagement.jsx), [leadershipRequestManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/leadershipRequestManagement.jsx), [myGroup.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/myGroup.jsx), [teamRequests.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/teamRequests.jsx).
10. **Related Backend Services & APIs:** `membership`, `joinRequest`, `leadershipRequest` modules; [membership.api.js](file:///home/arivu/groupManagementPortal/client/src/service/membership.api.js), [joinRequests.api.js](file:///home/arivu/groupManagementPortal/client/src/service/joinRequests.api.js), [leadershipRequests.api.js](file:///home/arivu/groupManagementPortal/client/src/service/leadershipRequests.api.js).
11. **Database Entities:** `memberships`, `join_requests`, `leadership_role_requests`, `group_rank`, `group_rank_rules`, `group_rank_rule_overrides`, `sgroup`, `activity_points_write_log`.
12. **Acceptance Criteria:** Membership mutations update group status, emit realtime events (`MEMBERSHIPS`, `JOIN_REQUESTS`, `LEADERSHIP_REQUESTS`), log to `audit_logs`, and sync Socket.IO student rooms.

---

## FR-05: Operational Phases & Automated Finalization [Verified]

1. **Description:** Scheduling non-overlapping evaluation phases with working-day calculation, Change Day, tier/individual targets, recommended target computation, and automated end-of-phase evaluation.
2. **Business Objective:** Run recurring academic evaluation cycles with deterministic phase-end eligibility evaluation and rank reviews.
3. **User Interaction:** Admins create phases, inspect recommended targets, update active phase settings/Change Day, and view phase history; students & admins see live phase countdowns in headers.
4. **Inputs & Outputs:** `POST /api/phases/create`, `POST /api/phases/:phase_id/targets`, `PUT /api/phases/:phase_id/change-day`, `PUT /api/phases/:phase_id/settings`, `GET /api/phases/recommended-targets`, `GET /api/phases/current`, `GET /api/phases/`, `GET /api/phases/working-days/preview`, `GET /api/phases/:phase_id`, `GET /api/phases/:phase_id/targets`, `GET /api/phases/:phase_id/is-change-day`.
5. **Business Logic:** Working days exclude weekends (Sat/Sun) and `holidays` table entries; `end_date` requires `>= 2` working days and non-overlapping time window; `phaseEndScheduler` and `phaseFinalization.cron` run on Cluster Worker 1 to finalize expired phases via `completePhaseWithEvaluation`.
6. **Validation Rules:** Non-empty `phase_name`, valid dates/times (`endAt > startAt`), `change_day_number` strictly between `1` and `total_working_days - 1`, all 4 tiers `D/C/B/A` present in targets with non-negative integers.
7. **Failure Scenarios:** Overlapping phase dates (`400`); `< 2` working days; invalid `change_day` outside `(start_date, min(today, end_date))`; modifying non-`ACTIVE` phase.
8. **Permission Requirements:** Reads & previews: all authenticated users; Creation, targets, Change Day, settings, recommended targets: `ADMIN`, `SYSTEM_ADMIN`.
9. **Related Frontend Components:** [phaseConfiguration.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/phaseConfiguration.jsx), [phaseHistory.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/phaseHistory.jsx), [changeDayManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/changeDayManagement.tsx), [adminHeader.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/components/ui/adminHeader.jsx), [studentHeader.jsx](file:///home/arivu/groupManagementPortal/client/src/students/components/ui/studentHeader.jsx).
10. **Related Backend Services & APIs:** [phase.service.js](file:///home/arivu/groupManagementPortal/server/modules/phase/phase.service.js), [phase.finalization.js](file:///home/arivu/groupManagementPortal/server/modules/phase/phase.finalization.js), [targetComputation.service.js](file:///home/arivu/groupManagementPortal/server/modules/phase/targetComputation.service.js), [phaseEndScheduler.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseEndScheduler.js), [phaseFinalization.cron.js](file:///home/arivu/groupManagementPortal/server/jobs/phaseFinalization.cron.js).
11. **Database Entities:** `phases`, `phase_targets`, `individual_phase_target`, `phase_end_jobs`, `holidays`.
12. **Acceptance Criteria:** Expired active phases are finalized once (idempotent via `phase_end_jobs` claiming), triggering `evaluatePhaseEligibility`, 5-phase `syncPendingGroupRankReviews`, cache invalidation (`leaderboard:`, `phases:`), and `PHASE_COMPLETED` realtime broadcasts.

---

## FR-06: Base Points, Group Points, Eligibility & Leaderboards [Verified]

1. **Description:** Recording student base points (and group points), evaluating phase eligibility with multiplier bonuses, overriding eligibility decisions, and serving student/group leaderboards.
2. **Business Objective:** Quantify individual and group performance per phase, incentivize exceeding targets via multipliers, and rank students/groups transparently.
3. **User Interaction:** Admins award base points and override eligibility; students view dashboard summary, eligibility history, and leaderboards.
4. **Inputs & Outputs:**
   - `POST /api/eligibility/base-points`: `{ student_id, points, reason, activity_date?, activity_at? }` -> `201`.
   - `POST /api/eligibility/phases/:phase_id/evaluate`: `{ force? }` -> evaluation summary.
   - `PUT /api/eligibility/phases/:phase_id/individual/:student_id/override` & `/group/:group_id/override`: `{ is_eligible, reason_code }`.
   - `GET /api/eligibility/leaderboards`, `/my-dashboard-summary`, `/individual/me/history`, `/admin/student-overview`, `/admin/student-profile/:student_id`, `/base-points/:student_id`, `/phases/:phase_id/individual`, `/phases/:phase_id/group`, `/phases/:phase_id/groups/:group_id/summary`, `/phases/:phase_id/individual/me`.
   - `GET/POST /api/group-points/*`, `GET /api/activity-points-write/logs`.
5. **Business Logic:**
   - Recording base points inserts `base_point_history`, increments `base_points`, and if student has an active group at `activity_at`, inserts `group_points`.
   - Eligible multiplier bonuses apply only to points *above* target (`max(points - target, 0) * (multiplier - 1)`): Individual `1.2x`, Group `D:1.1x`, `C:1.2x`, `B:1.3x`, `A:1.4x`.
6. **Validation Rules:** Joi schemas on base points, evaluate, student ID param, and overrides (`reason_code` 3–50 chars).
7. **Failure Scenarios:** Student/phase/group not found; **Known Bug:** `GET /api/eligibility/leaderboards?phase_id=<id>` fails due to `gep.created_at` column error in `eligibility.repository.js:1406`.
8. **Permission Requirements:** Base points write, evaluate, overrides, admin overviews, group points, sync logs: `ADMIN`, `SYSTEM_ADMIN`. Leaderboards & group summary: all authenticated. My dashboard/history/eligibility: `STUDENT`, `CAPTAIN`.
9. **Related Frontend Components:** [eligibilityManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/eligibilityManagement.jsx), [basePointsManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/basePointsManagement.jsx), [leaderboard.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/leaderboard.jsx), [eligibilityHistory.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/eligibilityHistory.jsx), [studentDashboard.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/studentDashboard.jsx).
10. **Related Backend Services & APIs:** `eligibility`, `groupPoint`, `activityPointsWrite` modules; [eligibility.api.js](file:///home/arivu/groupManagementPortal/client/src/service/eligibility.api.js).
11. **Database Entities:** `base_points`, `base_point_history`, `group_points`, `individual_eligibility`, `group_eligibility`, `individual_eligibility_points`, `group_eligibility_points`, `individual_eligibility_point_totals`, `group_eligibility_point_totals`, `activity_points_write_log`.
12. **Acceptance Criteria:** Points mutations invalidate `leaderboard:*` cache, broadcast `POINTS` and `ELIGIBILITY` realtime events, and update `*_point_totals` tables atomically.

---

## FR-07: Group Tier Requests & End-of-Phase Tier Changes [Verified]

1. **Description:** Captain/Admin-initiated tier promotion/demotion requests (`groupTierRequest`) and phase-based group tier evaluation/application (`teamChangeTier` / `groupTierChange`).
2. **Business Objective:** Adjust group tiers (`D <-> C <-> B <-> A`) either via mid-cycle requests or post-phase eligibility progression.
3. **User Interaction:** Captains/Admins request tier change; Admins approve/reject requests or preview/apply phase tier promotions/demotions.
4. **Inputs & Outputs:** `/api/group-tier-requests/*`, `/api/team-change-tier/*`, `/api/group-tier-change/*`.
5. **Business Logic:** Requests check `current_tier !== requested_tier` and derive `PROMOTION`/`DEMOTION`. Phase tier change locks non-`ACTIVE` groups to `DEMOTE`, defaults `ACTIVE` groups to `PROMOTE` if eligible in `phase_id` else `DEMOTE`, and records decisions in `team_change_tier` (unique per `(phase_id, group_id)`).
6. **Validation Rules:** `requested_tier in {A,B,C,D}`, `decision_reason` 3–255 chars; `group_id` positive int; optional override `change_action in {PROMOTE, DEMOTE}`.
7. **Failure Scenarios:** Frozen group; stale `current_tier` on approval; duplicate pending tier request; duplicate phase tier application. **Known Gap:** `GET /api/group-tier-requests/my` excludes `"STUDENT"` role, returning 403 to student-role captains.
8. **Permission Requirements:** Apply tier request: `CAPTAIN`, `ADMIN`, `SYSTEM_ADMIN` (service rejects `STUDENT`). Decisions, pending list, phase tier preview/apply: `ADMIN`, `SYSTEM_ADMIN`.
9. **Related Frontend Components:** [tierChangeRequestManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/tierChangeRequestManagement.jsx), [changeDayManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/changeDayManagement.tsx), [teamRequests.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/teamRequests.jsx).
10. **Related Backend Services & APIs:** `groupTierRequest`, `teamChangeTier`, `groupTierChange` modules; [groupTierRequests.api.js](file:///home/arivu/groupManagementPortal/client/src/service/groupTierRequests.api.js), [teamChangeTier.api.js](file:///home/arivu/groupManagementPortal/client/src/service/teamChangeTier.api.js).
11. **Database Entities:** `group_tier_change_requests`, `team_change_tier`, `sgroup`, `group_eligibility`, `activity_points_write_log`.
12. **Acceptance Criteria:** Tier decisions persist audit records and update `sgroup.tier` inside transactions.

---

## FR-08: Teams, Technical Hubs, Sections & Team Targets [Verified]

1. **Description:** Management of regular `TEAM` entities, `SECTION` sub-teams, technical `HUB`s with priority tiers (`PROMINENT`, `MEDIUM`, `LOW`), and team member targets.
2. **Business Objective:** Organize students across co-curricular teams, department sections, and technical hubs with balanced hub allocations.
3. **User Interaction:** Admins create/update/activate/freeze/archive teams & hubs and assign team targets; students browse and join/leave teams & hubs.
4. **Inputs & Outputs:** `/api/teams/*`, `/api/hubs/*`, `/api/sections/*`, `/api/team-targets/*`.
5. **Business Logic:**
   - Students can hold at most `2` active hubs per priority level (`PROMINENT: 2`, `MEDIUM: 2`, `LOW: 2`).
   - Students cannot leave a hub if it is the sole remaining allowed hub for an active `EVENT` team they belong to.
   - `sections` require a non-archived parent `TEAM` or `HUB`.
6. **Validation Rules:** Unique codes (`team_code`, `hub_code`), valid status transitions (`ACTIVE/INACTIVE/FROZEN/ARCHIVED`), `target_member_count >= 1`.
7. **Failure Scenarios:** Hub priority quota exceeded; leaving required event hub; duplicate active membership; frozen/inactive team/hub.
8. **Permission Requirements:** Admin CRUD/status/targets: `ADMIN`, `SYSTEM_ADMIN`; Directory/join/leave own: `STUDENT`, `CAPTAIN` (section leave is Admin-only).
9. **Related Frontend Components:** [teamManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/teamManagement.tsx), [hubManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/hubManagement.tsx), [teamTargetManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/teamTargetManagement.jsx), [teams.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/teams.jsx), [hubs.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/hubs.jsx).
10. **Related Backend Services & APIs:** `team`, `hub`, `section`, `teamTarget` modules.
11. **Database Entities:** `teams`, `team_membership`, `team_target`, `hubs`, `hub_membership`, `event_hub_access`.
12. **Acceptance Criteria:** Team/hub membership mutations emit `TEAM_MEMBERSHIPS` realtime events and update counts accurately.

---

## FR-09: Events, Event Groups, Join Requests & Team Invitations [Verified]

1. **Description:** Full event lifecycle with multi-round definitions, hub restrictions, `TEAM` vs `INDIVIDUAL` registration, student event-group creation, member invitations, join requests, and round progression.
2. **Business Objective:** Coordinate student participation in internal/external competitions and track round progression.
3. **User Interaction:** Admins create events/rounds and update `rounds_cleared`; students form event teams, invite teammates, respond to invites, or apply to join existing event groups.
4. **Inputs & Outputs:** `/api/events/*`, `/api/event-groups/*`, `/api/event-join-requests/*` (alias `/api/event-group-join-requests/*`), `/api/event-team-invitations/*`.
5. **Business Logic:**
   - `INDIVIDUAL` mode locks `min_members = 1`, `max_members = 1`.
   - Registration enforces `apply_by_student`, registration window dates, `event_hub_access` restriction, one active team per student per event, `max_members`, and `events.maximum_count` via `applied_count`.
   - Offline rounds default `od_proof_required = true` for round 2+ (`index > 0`), and clearing an `OFFLINE` round requires an `APPROVED` OD request.
6. **Validation Rules:** `event_code` unique; registration & event date ordering; valid round order & mode (`ONLINE`/`OFFLINE`); Joi on `eventJoinRequest`.
7. **Failure Scenarios:** Registration window closed; event `maximum_count` reached; student not in allowed hub; already in another team for event; expired invitation.
8. **Permission Requirements:** Event CRUD & round progress: `ADMIN`, `SYSTEM_ADMIN`; Event group creation, individual registration, invite response, join apply: `STUDENT`, `CAPTAIN`; Join request decision: Admin or team Captain.
9. **Related Frontend Components:** [eventManagement.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/eventManagement.tsx), [EventDetailsPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/events/EventDetailsPage.jsx), [eventJoinRequestManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/eventJoinRequestManagement.jsx), [events.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/events.jsx), [eventGroups.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/eventGroups.jsx).
10. **Related Backend Services & APIs:** `event`, `team`, `eventJoinRequest`, `eventTeamInvitation` modules.
11. **Database Entities:** `events`, `event_rounds`, `event_hub_access`, `teams`, `team_membership`, `event_join_request`, `event_team_invitations`, `on_duty_requests`.
12. **Acceptance Criteria:** Registration, invite acceptance, and join approval atomically update `team_membership` and `events.applied_count` without exceeding `maximum_count`.

---

## FR-10: On-Duty (OD) Requests & Multi-Tier Approval [Verified]

1. **Description:** Event-round-based OD submission with shortlist proof upload and 3-tier approval tracking (`faculty_status`, `hod_status`, `admin_status`).
2. **Business Objective:** Verify student team participation in offline event rounds and gate round progression on approved OD requests.
3. **User Interaction:** Event team Captains/Vice-Captains submit OD requests with proof on `/on-duty` or Event Details; Admins review Faculty/HOD/Admin statuses on `/on-duty-management` or `/on-duty-requests`.
4. **Inputs & Outputs:** `GET /api/on-duty/admin/events`, `GET /api/on-duty/admin/events/:eventId/teams`, `GET /api/on-duty/`, `GET /api/on-duty/my`, `GET /api/on-duty/team/:teamId`, `POST /api/on-duty/team/:teamId/apply`, `PUT /api/on-duty/:id/review`.
5. **Business Logic:** Only `CAPTAIN` or `VICE_CAPTAIN` of an `ACTIVE` `EVENT` team meeting `min_members` can apply for an `OFFLINE` round (`round_order <= rounds_cleared + 1`, before `round_end_date`). Proof is base64-decoded (`<= 5 MB`, `pdf/jpg/png/webp`) to `server/uploads/on-duty-proofs/`. Admin approval requires both `faculty_status === 'APPROVED'` and `hod_status === 'APPROVED'`, and advances `teams.rounds_cleared` to `max(rounds_cleared, round_order)`.
6. **Validation Rules:** Valid date range (`from <= to`), allowed MIME type, max 5 MB decoded buffer, required proof when `od_proof_required` is true (unless resubmitting with existing proof).
7. **Failure Scenarios:** Round not offline; team below `min_members`; missing proof when required; file > 5 MB; attempting admin approval before Faculty & HOD approval.
8. **Permission Requirements:** Submit: `STUDENT`, `CAPTAIN` (must be team Captain/Vice-Captain); Review & admin views: `ADMIN`, `SYSTEM_ADMIN`.
9. **Related Frontend Components:** [onDutyEventManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/onDutyEventManagement.jsx), [onDutyManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/onDutyManagement.jsx), [onDuty.jsx](file:///home/arivu/groupManagementPortal/client/src/students/pages/onDuty.jsx), [OnDutyUi.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/OnDutyUi.jsx).
10. **Related Backend Services & APIs:** `onDuty` module; [onDuty.api.js](file:///home/arivu/groupManagementPortal/client/src/service/onDuty.api.js).
11. **Database Entities:** `on_duty_requests`, `events`, `event_rounds`, `teams`, `team_membership`.
12. **Acceptance Criteria:** Valid proof saves to disk and cleans up on rollback; Admin approval updates `teams.rounds_cleared` atomically.

---

## FR-11: System Configuration, Holidays, Audit Logs & System Metrics [Verified]

1. **Description:** Admin configuration of operational policy/incubation settings and holiday calendar, plus searchable audit logs and live pool/socket metrics.
2. **Business Objective:** Provide tunable governance parameters without code deployments, full administrative accountability, and operational visibility.
3. **User Interaction:** Admins manage `/incubation-configuration`, `/holiday-management`, `/settings`, `/audit-logs`, and `/`.
4. **Inputs & Outputs:** `/api/system-config/{policy,incubation,holidays}`, `/api/audit-logs`, `/api/system-metrics/summary`.
5. **Business Logic:** Policy settings stored as key-value pairs in `system_settings` and cached in-process for 5 minutes; audit service logs actions safely (`logActionSafe`) and broadcasts `realtime:audit` to `admins` room.
6. **Validation Rules:** `min_group_members` & `max_group_members` in `1..200` (`min <= max`; `max >= 4` if leadership required); `incubation_duration_days` in `0..30`; holiday date `YYYY-MM-DD`.
7. **Failure Scenarios:** Invalid range/date; duplicate holiday date (`uq_holidays_date`).
8. **Permission Requirements:** `ADMIN`, `SYSTEM_ADMIN` only.
9. **Related Frontend Components:** [incubationConfiguration.tsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/incubationConfiguration.tsx), [holidayManagement.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/holidayManagement.jsx), [settingsPage.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/settingsPage.jsx), [auditLogs.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/auditLogs.jsx), [adminDashboard.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/adminDashboard.jsx).
10. **Related Backend Services & APIs:** `systemConfig`, `audit`, `systemMetrics` modules.
11. **Database Entities:** `system_settings`, `holidays`, `audit_logs`, `users`.
12. **Acceptance Criteria:** Policy/holiday updates write audit entries; `/api/system-metrics/summary` reports DB pool stats and active Socket.IO connection counts.

---

## FR-12: AI Support Assistant & Triage Ticket Queue [Verified]

1. **Description:** Conversational support assistant backed by Google Gemini (`@google/genai`) with structured JSON triage, deterministic DB fallback, automatic ticket escalation, and admin triage queue management.
2. **Business Objective:** Answer student/admin portal questions using live DB context while routing unresolved issues, bug reports, or policy disputes to human admins.
3. **User Interaction:** Users click floating `<SupportChatWidget />` or navigate to `/support`; admins triage escalated tickets at `/support-triage`.
4. **Inputs & Outputs:** `POST /api/support/chat`, `GET /api/support/suggestions`, `GET /api/support/my-tickets`, `GET /api/support/tickets`, `PATCH /api/support/tickets/:ticketId`.
5. **Business Logic:** Builds live `userContext` + `globalContext` from DB; tries `gemini-3.5-flash` then `gemini-3.5-flash-lite` (10s timeout, structured schema); falls back to deterministic keyword+DB engine if `GEMINI_API_KEY` is missing or Gemini fails; downgrades escalations with `ai_confidence < 0.65` to `NEEDS_CLARIFICATION`; deduplicates open tickets within 24h by `(user_id, category)` and emits `ADMIN_NOTIFICATIONS` on new escalation.
6. **Validation Rules:** Non-empty `message`; valid `status` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `DISMISSED`) on `PATCH /tickets/:ticketId`.
7. **Failure Scenarios:** Empty message (`400`); Gemini timeout/error (gracefully falls back to `DATABASE_FALLBACK`); ticket not found (`404`); rate limit (`supportChat` 15/min).
8. **Permission Requirements:** Chat, suggestions, `/my-tickets`: any authenticated user; `/tickets` & `PATCH /tickets/:ticketId`: `ADMIN`, `SYSTEM_ADMIN`.
9. **Related Frontend Components:** [SupportPage.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/pages/SupportPage.jsx), [SupportChatWidget.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/support/SupportChatWidget.jsx), [RichMarkdownRenderer.jsx](file:///home/arivu/groupManagementPortal/client/src/shared/components/support/RichMarkdownRenderer.jsx), [supportTriageQueue.jsx](file:///home/arivu/groupManagementPortal/client/src/admin/pages/supportTriageQueue.jsx).
10. **Related Backend Services & APIs:** `support` module; [support.api.js](file:///home/arivu/groupManagementPortal/client/src/service/support.api.js).
11. **Database Entities:** `support_triage_tickets` plus read-only context from `students`, `base_points`, `memberships`, `sgroup`, `hub_membership`, `on_duty_requests`, `phases`, `system_settings`, `events`.
12. **Acceptance Criteria:** Chat always returns a structured response (either Gemini or DB fallback) and persists escalated tickets without failing the user interaction.
