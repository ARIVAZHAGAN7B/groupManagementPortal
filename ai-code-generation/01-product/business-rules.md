# Business Rules

All rules below are directly verified from backend services, repositories, and SQL schemas.

---

## 1. Operational Policy Defaults (`system_settings`) [Verified]

Seeded defaults in [systemConfig.schema.sql](file:///home/arivu/groupManagementPortal/server/modules/systemConfig/systemConfig.schema.sql) and enforced in [systemConfig.service.js](file:///home/arivu/groupManagementPortal/server/modules/systemConfig/systemConfig.service.js):

| Setting Key | Default | Allowed Range / Type | Effect |
| --- | --- | --- | --- |
| `min_group_members` | `9` | `1..200`, `<= max_group_members` | Minimum active members required for a group to become `ACTIVE`. *(Note: `seedAll.js` overrides this to `4` in seeded environments.)* |
| `max_group_members` | `11` | `1..200`, `>= min_group_members`, `>= 4` if leadership required | Maximum active members allowed in a group; drives `vacancies`. *(Note: `seedAll.js` overrides this to `10`.)* |
| `incubation_duration_days` | `7` | `0..30` | Number of days added to `join_date` to compute `memberships.incubation_end_date` (when `> 0`). |
| `allow_student_group_creation` | `false` | Boolean | Controls whether `STUDENT` / `CAPTAIN` users can call `POST /api/groups`. *(Note: `seedAll.js` overrides to `true`.)* |
| `require_leadership_for_activation` | `true` | Boolean | Requires all 4 leadership roles (`CAPTAIN`, `VICE_CAPTAIN`, `STRATEGIST`, `MANAGER`) to activate a group. |
| `enforce_change_day_for_leave` | `true` | Boolean | Restricts student `leaveGroup` (and Captain `removeMembership`) to `currentPhase.change_day`. |

---

## 2. Group & Membership Rules [Verified]

1. **Single Active Group Rule:** A student may hold at most one `ACTIVE` row in `memberships` at a time (`membership.service.js`, `joinRequest.service.js`, `groupSwitch.service.js`).
2. **Leadership Uniqueness:** At most one active `CAPTAIN`, `VICE_CAPTAIN`, `STRATEGIST`, and `MANAGER` per group (`membership.service.js`, `joinRequest.service.js`, `leadershipRequest.service.js`).
3. **Group Statuses:** `ACTIVE`, `INACTIVE`, `FROZEN`, `ARCHIVED` (`sgroup.status`).
   - `FROZEN` groups cannot accept join requests, direct joins, leadership requests, tier change requests, or group switches.
   - Admin `PUT /api/groups/:id/activate` requires member count in `[min, max]` + all 4 leadership roles (if required), unless `force: true` is passed.
   - **Inconsistency [Verified]:** `membership.service.js` (`joinGroup`, `leaveGroup`), `joinRequest.service.js`, and `groupSwitch.service.js` auto-update `sgroup.status` based only on member count (`min..max`), without checking `require_leadership_for_activation` and sometimes without protecting `FROZEN`/`ARCHIVED` status. Meanwhile `leadershipRequest.service.js` (`refreshGroupStatusTx`) checks both count and leadership and preserves `FROZEN`.
4. **Rejoin Deadline Rule (`membership.service.js`):**
   - When a student leaves a group (`leave_date`), their rejoin deadline is `23:59:59.999` on the **next working day** (`getNextWorkingDay` skips Saturday and Sunday, **but does not check `holidays`** `[Verified]`).
   - Direct join (`joinGroupService`) blocks joining if the deadline has passed.
   - Join request approval (`decideJoinRequest`) blocks expired students unless `actorIsAdmin === true` (admins override expired deadlines).
5. **Change Day Rule:**
   - Group switching (`groupSwitch.service.js`) and student leaving (`leaveGroupService` when `enforce_change_day_for_leave = true`) are allowed only when today matches `currentPhase.change_day`.
   - **Timezone Bug [Verified]:** `groupSwitch.service.js` compares UTC date (`toISOString().split("T")[0]`), while `phase.service.js` and `membership.service.js` use local server date (`getFullYear()`/`getMonth()`/`getDate()`).

---

## 3. 5-Phase Group Rank Review Rules [Verified]

Implemented in [membership.service.js](file:///home/arivu/groupManagementPortal/server/modules/membership/membership.service.js):

1. **Trigger:** Runs every 5th `COMPLETED` phase (`reviewCycleNumber % 5 === 0`) via `syncPendingGroupRankReviews()` during phase finalization or server startup warmup.
2. **Eligibility for Review:** Active members at the review phase end timestamp who have `loyalty_phase_count >= 5` (number of completed phases overlapping their membership).
3. **Rule Thresholds:** Uses group-specific `group_rank_rule_overrides` if present, else system `group_rank_rules` (`LOYALTY`, `CONTRIBUTION`, `RELIABILITY`), else hardcoded defaults.
4. **Weighted Score Caps (Max 100):**
   - `LOYALTY`: up to `30` points (scaled against `rank_1_min_value`).
   - `CONTRIBUTION`: up to `40` points (`SUM(group_points.points)` up to review time, scaled against `rank_1_min_value`).
   - `RELIABILITY`: up to `30` points (`individual_eligibility.is_eligible = 1` count during membership, scaled against `rank_1_min_value`).
5. **Rank Slot Caps (`MEMBER_RANK_LIMIT = 2`):**
   - Sorted by `total_score DESC`, `contribution_points DESC`, `reliability DESC`, `loyalty DESC`, `join_date ASC`, `membership_id ASC`.
   - Positions 1–2 -> Rank `1`; 3–4 -> Rank `2`; 5–6 -> Rank `3`; 7–8 -> Rank `4`; remaining -> Rank `5`.
   - Manual `member_rank_override` (`1..5`) by Admins also enforces max `2` active members per rank for ranks `1..4`.

---

## 4. Phase & Working-Day Rules [Verified]

Implemented in [phase.service.js](file:///home/arivu/groupManagementPortal/server/modules/phase/phase.service.js) and [targetComputation.service.js](file:///home/arivu/groupManagementPortal/server/modules/phase/targetComputation.service.js):

1. **Working Days:** Dates from `start_date` to `end_date` inclusive excluding Saturday, Sunday, and active dates in `holidays`.
2. **Phase Window Constraints:**
   - Must have `end_date > start_date`, `endAt > startAt`, `total_working_days >= 2`, and `1 <= change_day_number < total_working_days`.
   - Must not overlap any existing phase window (`ensureNoPhaseWindowOverlap`).
3. **Recommended Targets:** Computed from the most recent phase with recorded eligibility results (or configured targets): `Math.ceil(avg_eligible_points * 0.9)` per tier and individually.
4. **Tier Change Progression (`teamChangeTier.service.js`):**
   - Tier ladder: `D -> C -> B -> A`.
   - Non-`ACTIVE` groups are locked to `DEMOTE` (`${status}_AUTO_DEMOTE`).
   - `ACTIVE` groups default to `PROMOTE` if `last_phase_eligible === true`, else `DEMOTE` (overridable by admin, clamped at `D` floor and `A` ceiling).

---

## 5. Points, Eligibility & Multiplier Rules [Verified]

Implemented in [eligibility.service.js](file:///home/arivu/groupManagementPortal/server/modules/eligibility/eligibility.service.js):

1. **Base Points Dual-Write:** Recording base points for a student inserts `base_point_history`, updates `base_points.total_base_points`, and if the student held an `ACTIVE` membership at `activity_at`, also writes a matching row to `group_points`.
2. **Phase Points Window:** Base points and group points earned between `phase.start_at` and `phase.end_at` count toward that phase.
3. **Eligibility Evaluation:**
   - Student eligible if `this_phase_base_points >= individual_phase_target.target`.
   - Group eligible if `this_phase_group_points >= phase_targets[group.tier].group_target`.
   - Existing `COMPLETED` phase snapshots are preserved unless `evaluatePhaseEligibility(phaseId, { force: true })` is called.
4. **Multiplier Bonus Formula:**
   - Bonus points are awarded **only on excess points above target**:
     `bonus = round2(max(source_points - target_points, 0) * (multiplier - 1))`
     `awarded_points = round2(source_points + bonus)` *(when eligible; `0` bonus when ineligible)*.
   - **Individual Eligible Multiplier:** `1.20x` (ineligible `1.00x`).
   - **Group Eligible Multipliers by Tier:** `D = 1.10x`, `C = 1.20x`, `B = 1.30x`, `A = 1.40x` (ineligible `1.00x`).

---

## 6. Hubs, Events & On-Duty (OD) Rules [Verified]

1. **Hub Priority Quotas ([hubRules.js](file:///home/arivu/groupManagementPortal/server/modules/hub/hubRules.js)):**
   - Levels: `PROMINENT`, `MEDIUM`, `LOW`. Maximum `2` active hub memberships per priority level per student (`6` max total).
   - **Event Hub Access ([eventHubEligibility.service.js](file:///home/arivu/groupManagementPortal/server/modules/event/eventHubEligibility.service.js)):** If an event defines `event_hub_access` rows, a student must hold an active membership in at least one listed active hub to join/register. Note: the 2-2-2 hub quota check sets `bypassed: true` and does **not** currently block event participation (`[NEEDS DEVELOPER DECISION]`).
   - **Hub Leave Lock (`hub.service.js`):** A student cannot leave a hub if they are in an active `EVENT` team for a hub-restricted event and leaving would leave them with zero allowed hubs.
2. **Event Registration (`event.service.js`, `team.service.js`, `eventParticipation.service.js`):**
   - `INDIVIDUAL` mode enforces `min_members = 1, max_members = 1`.
   - One active event team per student per event.
   - `events.applied_count` counts active `EVENT` teams having `active_member_count >= COALESCE(min_members, 1)` and must stay `<= events.maximum_count`.
3. **On-Duty (OD) & Round Progression (`onDuty.service.js`, `team.service.js`):**
   - OD applies only to `OFFLINE` rounds (`round_order <= team.rounds_cleared + 1`, within `round_end_date`), submitted by team `CAPTAIN` or `VICE_CAPTAIN` of a team meeting `min_members`.
   - Proof upload (PDF/JPG/PNG/WEBP, max `5 MB`) is required when `event_rounds.od_proof_required = true` (defaults `true` for round 2+ on offline rounds).
   - `admin_status = 'APPROVED'` requires `faculty_status === 'APPROVED'` AND `hod_status === 'APPROVED'`.
   - Approving OD advances `teams.rounds_cleared` to `max(rounds_cleared, round_order)`. Similarly, admin `updateEventTeamRoundsCleared` checks for an `APPROVED` OD request before clearing an `OFFLINE` round.

---

## 7. AI Support Triage Rules [Verified]

Implemented in [support.constants.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.constants.js), [support.triage.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.triage.js), and [support.service.js](file:///home/arivu/groupManagementPortal/server/modules/support/support.service.js):

1. **Resolution Types:** `ANSWERED`, `NEEDS_CLARIFICATION`, `NEEDS_ADMIN_REVIEW`, `NEEDS_HOD_OR_FACULTY`, `BUG_REPORT`.
2. **Low-Confidence Guardrail:** If AI classifies an escalation type (`NEEDS_ADMIN_REVIEW`, `NEEDS_HOD_OR_FACULTY`, `BUG_REPORT`) with `ai_confidence < 0.65`, `normalizeTriageResult` downgrades it to `NEEDS_CLARIFICATION`, `LOW` priority, `SELF_SERVICE` queue (no ticket created).
3. **24h Deduplication:** Open/in-progress tickets for the same `(user_id, category)` within 24 hours are updated with appended conversation history instead of creating duplicate tickets.
