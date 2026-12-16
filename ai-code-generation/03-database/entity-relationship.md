# Entity-Relationship Diagram

Verified across all 41 tables and foreign keys in `server/sql/` and `server/modules/*/*.schema.sql`.

---

## 1. Core Users, Groups, Memberships & Requests [Verified]

```mermaid
erDiagram
    users ||--o| students : "user_id (CASCADE)"
    users ||--o| admins : "user_id (CASCADE)"

    sgroup ||--o{ memberships : "group_id (CASCADE)"
    students ||--o{ memberships : "student_id (CASCADE)"

    sgroup ||--o{ join_requests : "group_id (CASCADE)"
    students ||--o{ join_requests : "student_id (CASCADE)"
    admins ||--o{ join_requests : "decision_by (SET NULL)"

    memberships ||--o{ leadership_role_requests : "membership_id (RESTRICT)"
    students ||--o{ leadership_role_requests : "student_id (RESTRICT)"
    sgroup ||--o{ leadership_role_requests : "group_id (RESTRICT)"
    admins ||--o{ leadership_role_requests : "decision_by_admin_id (SET NULL)"

    sgroup ||--o{ group_tier_change_requests : "group_id (RESTRICT)"
    students ||--o{ group_tier_change_requests : "requested_by_student_id (SET NULL)"
    admins ||--o{ group_tier_change_requests : "requested/decided (SET NULL)"

    sgroup ||--o{ group_rank_rule_overrides : "group_id (CASCADE)"
    memberships ||--o{ group_rank_rule_overrides : "updated_by_membership_id (SET NULL)"

    sgroup ||--o{ group_rank : "group_id (CASCADE)"
    memberships ||--o{ group_rank : "membership_id (CASCADE)"
    students ||--o{ group_rank : "student_id (CASCADE)"
    phases ||--o{ group_rank : "review_phase_id (RESTRICT)"
```

---

## 2. Phases, Points, Eligibility & Tier Progression [Verified]

```mermaid
erDiagram
    phases ||--o{ phase_targets : "phase_id (CASCADE)"
    phases ||--o| individual_phase_target : "phase_id (CASCADE)"
    phases ||--o| phase_end_jobs : "phase_id (CASCADE)"

    students ||--o| base_points : "student_id (CASCADE)"
    students ||--o{ base_point_history : "student_id (CASCADE)"

    students ||--o{ group_points : "student_id (CASCADE)"
    sgroup ||--o{ group_points : "group_id (CASCADE)"
    memberships ||--o{ group_points : "membership_id (CASCADE)"

    students ||--o{ individual_eligibility : "student_id (CASCADE)"
    phases ||--o{ individual_eligibility : "phase_id (RESTRICT)"

    sgroup ||--o{ group_eligibility : "group_id (RESTRICT)"
    phases ||--o{ group_eligibility : "phase_id (RESTRICT)"

    students ||--o{ individual_eligibility_points : "student_id (CASCADE)"
    phases ||--o{ individual_eligibility_points : "phase_id (RESTRICT)"
    students ||--o| individual_eligibility_point_totals : "student_id (CASCADE)"

    sgroup ||--o{ group_eligibility_points : "group_id (RESTRICT)"
    phases ||--o{ group_eligibility_points : "phase_id (RESTRICT)"
    sgroup ||--o| group_eligibility_point_totals : "group_id (RESTRICT)"

    phases ||--o{ team_change_tier : "phase_id (RESTRICT)"
    phases ||--o{ team_change_tier : "previous_phase_id (SET NULL)"
    sgroup ||--o{ team_change_tier : "group_id (RESTRICT)"
    admins ||--o{ team_change_tier : "approved_by_admin_id (RESTRICT)"
```

---

## 3. Events, Teams, Hubs & On-Duty [Verified]

```mermaid
erDiagram
    events ||--o{ event_rounds : "event_id (CASCADE)"
    events ||--o{ event_hub_access : "event_id (CASCADE)"
    hubs ||--o{ event_hub_access : "hub_id (CASCADE)"

    hubs ||--o{ hub_membership : "hub_id (CASCADE)"
    students ||--o{ hub_membership : "student_id (CASCADE)"

    events ||--o{ teams : "event_id (SET NULL)"
    teams ||--o{ teams : "parent_team_id (SET NULL)"
    teams ||--o| team_target : "team_id (CASCADE)"

    teams ||--o{ team_membership : "team_id (CASCADE)"
    students ||--o{ team_membership : "student_id (CASCADE)"

    teams ||--o{ event_join_request : "team_id (CASCADE)"
    students ||--o{ event_join_request : "student_id (CASCADE)"

    events ||--o{ event_team_invitations : "event_id (CASCADE)"
    teams ||--o{ event_team_invitations : "team_id (CASCADE)"
    students ||--o{ event_team_invitations : "inviter/invitee (CASCADE)"

    events ||--o{ on_duty_requests : "event_id (CASCADE)"
    event_rounds ||--o{ on_duty_requests : "round_id (CASCADE)"
    teams ||--o{ on_duty_requests : "team_id (CASCADE)"
    students ||--o{ on_duty_requests : "requested_by_student_id (CASCADE)"
```

---

## 4. Standalone / Unconstrained Tables (No Foreign Keys) [Verified]

The following tables intentionally or historically omit SQL `FOREIGN KEY` constraints (linked only logically by ID strings/integers):
- `system_settings`, `holidays` ([systemConfig.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/systemConfig/systemConfig.schema.sql))
- `group_rank_rules` ([membership.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.schema.sql))
- `activity_points_write_log` ([activityPointsWrite.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/activityPointsWrite/activityPointsWrite.schema.sql))
- `audit_logs` ([audit.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/audit/audit.schema.sql))
- `support_triage_tickets` ([support.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/support/support.schema.sql))
- Soft references without FK: `events.created_by`, `teams.created_by`, `hubs.created_by`, `team_target.updated_by`, `team_membership.assigned_by`, `hub_membership.assigned_by`, `join_requests.decision_by_user_id`, `event_join_request.decision_by_user_id`, `on_duty_requests.reviewed_by_user_id`.
