# Relationships, Constraints & Cascading Behavior

---

## 1. Cascading & Deletion Matrix [Verified]

| Child Table | Parent Table(s) | `ON UPDATE` | `ON DELETE` | Notes |
| --- | --- | --- | --- | --- |
| `students`, `admins` | `users` | `CASCADE` | `CASCADE` | User deletion removes student/admin profile. |
| `phase_targets`, `individual_phase_target` | `phases` | `CASCADE` | `CASCADE` | Deleting phase cleans targets. |
| `phase_end_jobs` | `phases` | *(default `RESTRICT`)* | `CASCADE` | Job removed if phase deleted. |
| `memberships` | `students`, `sgroup` | `CASCADE` | `CASCADE` | — |
| `group_rank_rule_overrides` | `sgroup` / `memberships` | `CASCADE` | `CASCADE` / `SET NULL` | Preserves override if updating member leaves/is removed. |
| `group_rank` | `phases` / `sgroup`, `memberships`, `students` | `CASCADE` | `RESTRICT` (phase) / `CASCADE` (others) | Prevents accidental deletion of reviewed phases. |
| `join_requests` | `students`, `sgroup` / `admins` | `CASCADE` | `CASCADE` / `SET NULL` | — |
| `leadership_role_requests` | `memberships`, `students`, `sgroup` / `admins` | `CASCADE` | `RESTRICT` / `SET NULL` | Blocks deleting group/student/membership with leadership request history. |
| `group_tier_change_requests` | `sgroup` / `students`, `admins` | `CASCADE` | `RESTRICT` / `SET NULL` | Blocks deleting group with tier change request history. |
| `team_change_tier` | `phases`, `sgroup`, `admins` / `previous_phase_id` | `CASCADE` | `RESTRICT` / `SET NULL` | Audit-style integrity on tier progression records. |
| `group_points` | `students`, `sgroup`, `memberships` | `CASCADE` | `CASCADE` | — |
| `base_points`, `base_point_history`, `individual_eligibility_point_totals` | `students` | *(default `RESTRICT`)* | `CASCADE` | — |
| `individual_eligibility`, `individual_eligibility_points` | `students` / `phases` | `RESTRICT` / `CASCADE` | `CASCADE` / `RESTRICT` | Prevents deleting evaluated phases. |
| `group_eligibility`, `group_eligibility_points` | `sgroup`, `phases` | `CASCADE` | `RESTRICT` | Prevents deleting evaluated groups/phases. |
| `group_eligibility_point_totals` | `sgroup` | `CASCADE` | `RESTRICT` | — |
| `event_rounds`, `event_hub_access` | `events`, `hubs` | `CASCADE` / `RESTRICT` | `CASCADE` | — |
| `hub_membership` | `hubs`, `students` | `RESTRICT` | `CASCADE` | — |
| `teams` | `events`, `teams(parent_team_id)` | `CASCADE` | `SET NULL` | Teams survive event/parent deletion as detached records. |
| `team_membership`, `team_target`, `event_join_request`, `event_team_invitations`, `on_duty_requests` | `teams`, `students`, `events`, `event_rounds` | `CASCADE` | `CASCADE` | — |

---

## 2. Database-Enforced Uniqueness & Check Constraints [Verified]

### Unique Constraints
- `users(email)` (`uq_users_email`)
- `students(user_id)` (`uq_students_user_id`), `admins(user_id)` (`uq_admins_user_id`)
- `sgroup(group_code)`, `events(event_code)`, `hubs(hub_code)`, `teams(team_code)`
- `holidays(holiday_date)`, `team_target(team_id)`, `phase_end_jobs(phase_id)`
- `phase_targets(phase_id, tier)`, `individual_phase_target(phase_id)`
- `event_rounds(event_id, round_order)`
- `group_rank_rules(rule_code)`, `group_rank_rule_overrides(group_id, rule_code)`, `group_rank(review_phase_id, membership_id)`
- `individual_eligibility(student_id, phase_id)`, `group_eligibility(group_id, phase_id)`
- `individual_eligibility_points(student_id, phase_id)`, `group_eligibility_points(group_id, phase_id)`
- `team_change_tier(phase_id, group_id)`
- `on_duty_requests(round_id, team_id)`
- `support_triage_tickets(ticket_code)`

### Check Constraints
- `group_tier_change_requests`: `chk_gtcr_tier_change_non_equal CHECK (current_tier <> requested_tier)`.

---

## 3. Invariants Enforced Only in Application Code (Not DB Constraints) [Verified]

Because MySQL does not support partial unique indexes (`WHERE status = 'ACTIVE'`), the following invariants depend on service-layer transactions and `FOR UPDATE` locks:
- **At most 1 `ACTIVE` group membership per student** (`memberships`) — currently lacks a transaction in `joinGroupService`!
- **At most 1 `ACTIVE` holder per leadership role per group** (`memberships`).
- **At most 1 `PENDING` join request per `(student_id, group_id)`** (`join_requests`) and **per `(student_id, team_id)`** (`event_join_request`).
- **At most 2 `ACTIVE` hubs per priority level per student** (`hub_membership`) — currently locks `hubs` instead of `students`, leaving a cross-hub race condition.
- **At most 1 `ACTIVE` event team per student per event** (`team_membership` joined to `teams`).
- **Non-overlapping `phases` date/time windows.**
