# Module Responsibilities & Dependency Boundaries

> **Source of Truth:** `server/app.js`, `server/modules/*`, `server/controllers/*`, `server/routes/*`.

---

## 1. Backend Module Responsibility Matrix [Verified]

| Module / Directory | Route Prefix (`server/app.js`) | Primary Responsibility | Owned Tables | Cross-Module Dependencies |
| --- | --- | --- | --- | --- |
| `auth` (`routes/` + `controllers/`) | `/api/auth` | Login, demo accounts, logout, `/me` session | `users` (read), `students`/`admins` (read) | `utils/jwt`, `config/runtime` |
| `register` (`routes/` + `controllers/`) | `/api/register` | Admin/student account creation & bulk student seed | `users`, `students`, `admins` | `utils/department.service` |
| `getProfiles` (`server/getProfiles.js`) | `/api/profile` | Authenticated profile + linked `studentId`/`adminId` | `users` (read) | `joinRequest.service` |
| `group` | `/api/groups` | Group CRUD, discovery, activation/freeze, switch | `sgroup` | `systemConfig`, `phase`, `eligibility`, `membership`, `activityPointsWrite`, `audit`, `cacheService` |
| `membership` | `/api/membership` | Direct join/leave, roles, ranks, 5-phase rank review, rank rules | `memberships`, `group_rank`, `group_rank_rules`, `group_rank_rule_overrides` | `systemConfig`, `phase`, `eligibility`, `activityPointsWrite`, `audit`, `realtime/events` |
| `joinRequest` | `/api/join-requests` | Group join application & captain/admin approval | `join_requests` | `systemConfig`, `membership`, `activityPointsWrite`, `audit`, `realtime/events` |
| `leadershipRequest` | `/api/leadership-requests` | Leadership role application, approval, group status refresh, admin alerts | `leadership_role_requests` | `systemConfig`, `audit`, `realtime/events` |
| `phase` | `/api/phases` | Phase CRUD, working days, Change Day, targets, recommended targets, finalization | `phases`, `phase_targets`, `individual_phase_target`, `phase_end_jobs` | `systemConfig`, `eligibility`, `membership`, `jobs/phaseEndScheduler`, `audit`, `realtime/events`, `cacheService` |
| `eligibility` | `/api/eligibility` | Base points write, phase evaluation, multipliers, overrides, leaderboards, student overview | `base_points`, `base_point_history`, `individual_eligibility*`, `group_eligibility*` | `phase`, `groupPoint`, `team`, `hub`, `activityPointsWrite`, `audit`, `realtime/events`, `cacheService` |
| `groupPoint` | `/api/group-points` | Group point ledger read/write | `group_points` | `audit`, `realtime/events`, `cacheService` |
| `activityPointsWrite` | `/api/activity-points-write` | Internal activity-point sync log (`MIMICKED_INTERNAL` / `EXTERNAL_READY`) | `activity_points_write_log` | None (leaf dependency) |
| `groupTierRequest` | `/api/group-tier-requests` | Captain/admin tier promotion/demotion requests & notifications | `group_tier_change_requests` | `audit`, `realtime/events` |
| `teamChangeTier` | `/api/team-change-tier` | End-of-phase tier progression preview & apply | `team_change_tier` | `phase`, `eligibility`, `activityPointsWrite`, `audit` |
| `groupTierChange` | `/api/group-tier-change` | Alias routes delegating to `teamChangeTier.service.js` | *(Delegates to `teamChangeTier`)* | `teamChangeTier.service`, `audit` |
| `event` | `/api/events` | Event & round CRUD, hub eligibility & participation capacity helpers | `events`, `event_rounds` | `hub` (`hubRules`, `hub.repository`), `team` (read) |
| `team` | `/api/teams`, `/api/event-groups` | Regular teams & event groups CRUD, memberships, student registration, round progress | `teams`, `team_membership` | `event` (`eventHubEligibility`, `eventParticipation`), `eventTeamInvitation`, `realtime/events` |
| `eventJoinRequest` | `/api/event-join-requests`, `/api/event-group-join-requests` | Event group join apply & decision | `event_join_request` | `event`, `team`, `realtime/events` |
| `eventTeamInvitation` | `/api/event-team-invitations` | Event team teammate invitations & responses | `event_team_invitations` | `event`, `team`, `realtime/events` |
| `hub` | `/api/hubs` | Technical hubs CRUD, 2-2-2 priority memberships, event hub lock | `hubs`, `hub_membership`, `event_hub_access` | `hubRules`, `realtime/events` |
| `section` | `/api/sections` | Section sub-teams (`team_type='SECTION'`) CRUD & memberships | *(Uses `teams`, `team_membership`)* | `team.repository`, `hub` |
| `teamTarget` | `/api/team-targets` | Target member count per team | `team_target` | `team` (read) |
| `onDuty` | `/api/on-duty` | OD event/team views, base64 proof upload, 3-tier review & round advancement | `on_duty_requests` | `event`, `team` |
| `systemConfig` | `/api/system-config` | Operational policy, incubation days, holiday calendar | `system_settings`, `holidays` | `audit` |
| `audit` | `/api/audit-logs` | Audit log persistence & search | `audit_logs` | `realtime/events` |
| `systemMetrics` | `/api/system-metrics` | User counts, DB pool metrics, Socket.IO connection summary | `users` (read) | `config/db`, `realtime/socket` |
| `support` | `/api/support` | Gemini AI chat, deterministic DB fallback, ticket escalation & admin triage queue | `support_triage_tickets` | `systemConfig`, `realtime/events`, `@google/genai` |

---

## 2. Internal Dependency Graph & Boundary Rules [Verified]

```mermaid
flowchart TD
    Auth["auth / register"] --> DB[(MySQL)]
    Core["group / membership / joinRequest / leadershipRequest"] --> SysCfg["systemConfig"]
    Core --> APW["activityPointsWrite"]
    Phase["phase"] --> Elig["eligibility"]
    Phase --> Membership["membership"]
    Elig --> Phase
    Elig --> GP["groupPoint"]
    Elig --> APW
    TCT["teamChangeTier / groupTierChange"] --> Elig
    TCT --> APW
    Team["team / eventJoinRequest / eventTeamInvitation"] --> Event["event"]
    Event --> Hub["hub"]
    OD["onDuty"] --> Event
    OD --> Team
    All["Controllers / Services"] --> Audit["audit"]
    All --> RT["realtime/events"]
```

### Observed Boundary Violations / Circularity to Avoid [Verified]
- **`phase` <-> `eligibility` bidirectional dependency:** `phase.finalization.js` calls `eligibilityService.evaluatePhaseEligibility`, while `eligibility.service.js` imports `phase.repository.js`. Keep shared queries in repositories or leaf services to avoid circular initialization bugs.
- **`getProfiles.js` coupling to `joinRequest.service.js`:** `server/getProfiles.js` imports `getStudentIdByUserId` / `getAdminIdByUserId` from `modules/joinRequest/joinRequest.service.js` instead of a shared user/profile repository.
- **Duplicate `getStudentIdByUserId` / `getAdminIdByUserId` helpers:** Reimplemented separately inside `joinRequest`, `leadershipRequest`, `groupTierRequest`, `teamChangeTier`, `membership`, `eventJoinRequest`, `eventTeamInvitation`, `onDuty`, `team`, `hub`, `section` (note that `joinRequest`, `leadershipRequest`, `groupTierRequest`, and `teamChangeTier` also auto-insert missing `admins` rows). **Rule:** When modifying or adding actor lookups, do not duplicate a new copy — extract or reuse a shared helper if touching that area with approval.
