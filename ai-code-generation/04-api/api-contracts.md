# API Contracts (Complete Verified Endpoint Inventory)

All endpoints below are verified from [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js), `server/routes/*.js`, `server/getProfiles.js`, and all 23 `server/modules/*/*.routes.js` files. **No unimplemented endpoints are listed in Section 1.**

> **Global Middleware:** Every `/api/*` route passes through `rateLimiters.globalApi`.
> **Legend:** `Auth` = `authenticate` JWT cookie required; `Roles` = `authorize(...)` allowed roles (`A`=`ADMIN`, `SA`=`SYSTEM_ADMIN`, `S`=`STUDENT`, `C`=`CAPTAIN`).

---

## 1. Existing Implemented Endpoints [Verified]

### Auth & Registration & Profile
| Method | Full Route | Auth / Roles | Request Params / Body | Success Response & Status | Source |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public (`authLoginIp`, `authLoginAccount`) | `{ email, password }` | `200 { message, role, userId, name, sessionExpiresAt }` + cookie `token` | [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js) |
| `GET` | `/api/auth/demo-accounts` | Public (`authDemoAccounts`) | — | `200 { students: [], admins: [] }` | [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js) |
| `POST` | `/api/auth/logout` | Auth (any) | — | `200 { message }` (clears cookie) | [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js) |
| `GET` | `/api/auth/me` | Auth (any) | — | `200 { userId, role, name, sessionExpiresAt }` | [auth.routes.js](file:///home/arivu/groupManagementPortal/server/routes/auth.routes.js) |
| `GET` | `/api/profile` | Auth (any) | — | `200 { userId, name, role, studentId?, adminId? }` | [getProfiles.js](file:///home/arivu/groupManagementPortal/server/getProfiles.js) |
| `POST` | `/api/register/student` | Auth / `A, SA` (`registerUser`) | `{ name, email, password, student_id, department, year }` | `201 { message }` | [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js) |
| `POST` | `/api/register/admin` | Auth / `A, SA` (`registerUser`) | `{ name, email, password, admin_id, admin_role }` | `201 { message }` | [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js) |
| `POST` | `/api/register/seed` | Auth / `A` (`registerSeedBulk`) | `Array<{ name, email, password, student_id, department, year }>` | `201 { success: [], failed: [] }` | [register.routes.js](file:///home/arivu/groupManagementPortal/server/routes/register.routes.js) |

### Groups (`/api/groups`)
| Method | Route | Auth / Roles | Params / Query / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/groups` | Auth / `A, SA, S, C` (`writeAction`) | `{ group_code, group_name, tier?, status?, accepting_applications?, joining_conditions? }` | `201` created group |
| `POST` | `/api/groups/switch` | Auth / `S, C` (`writeAction`) | `{ newGroupId }` | `200` switch result |
| `GET` | `/api/groups` | Auth / `A, SA, S, C` | Query: `exclude_status, q, tier, status, captain, accepting, has_vacancy, min_points, eligibility_status` | `200` array of groups (8s cached) |
| `GET` | `/api/groups/:id` | Auth / `A, SA, S, C` | `:id` (group_id) | `200` group object / `404` |
| `PUT` | `/api/groups/:id` | Auth / `A, SA` | `{ group_name, tier, status, accepting_applications?, joining_conditions? }` | `200` updated group |
| `PUT` | `/api/groups/:id/application-settings` | Auth / `A, SA, C` | `{ accepting_applications, joining_conditions? }` | `200` updated settings |
| `DELETE` | `/api/groups/:id` | Auth / `A, SA` | `:id` | `200` soft-deleted (`INACTIVE`) |
| `PUT` | `/api/groups/:id/activate` | Auth / `A, SA` | `{ force?: boolean }` | `200` activated group |
| `PUT` | `/api/groups/:id/freeze` | Auth / `A, SA` | `:id` | `200` frozen group |

### Membership (`/api/membership`)
| Method | Route | Auth / Roles | Params / Query / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/membership/join/:groupId` | Auth / `S` (`writeAction`) | `:groupId`, optional `{ role? }` | `201` membership |
| `POST` | `/api/membership/leave` | Auth / `S, C` (`writeAction`) | `{ groupId }` | `200` `{ ..., rejoin_deadline_at }` |
| `GET` | `/api/membership/my-group` | Auth / `S, C` | — | `200 { group, rejoin_deadline }` |
| `GET` | `/api/membership/` | Auth / `A, SA` | Query filters | `200` memberships list |
| `GET` | `/api/membership/group/:groupId` | Auth / `A, C, S, SA` | `:groupId` | `200` group members + rank metadata |
| `GET` | `/api/membership/group/:groupId/rank-history` | Auth / `A, C, S, SA` | `:groupId` | `200` `group_rank` rows |
| `GET` | `/api/membership/group/:groupId/rank-rules` | Auth / `A, C, S, SA` | `:groupId` | `200` effective rank rules |
| `PUT` | `/api/membership/group/:groupId/rank-rules` | Auth / `C, A, SA` | `{ use_system_default?, rules? }` | `200` updated rules |
| `PUT` | `/api/membership/:membershipId/role` | Auth / `S, C, A, SA` | `{ role }` (`CAPTAIN\|VICE_CAPTAIN\|STRATEGIST\|MANAGER\|MEMBER`) | `200` updated role |
| `PUT` | `/api/membership/:membershipId/rank` | Auth / `S, C, A, SA` *(service: Admin only)* | `{ rank: 1..5 \| "AUTO" \| null }` | `200` updated rank override |
| `DELETE` | `/api/membership/:membershipId` | Auth / `A, SA, C` | `{ reason }` (`<= 500` chars) | `200` removed membership |

### Join Requests (`/api/join-requests`)
| Method | Route | Auth / Roles | Params / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/join-requests/apply` | Auth / `S, C` (`writeAction`) | Joi `{ group_id }` | `201` request |
| `PUT` | `/api/join-requests/:requestId/decision` | Auth / `S, C, A, SA` (`writeAction`) | Joi `{ status: APPROVED\|REJECTED, decision_reason, approved_role? }` | `200` decision result |
| `GET` | `/api/join-requests/group/:groupId/pending` | Auth / `S, C, A, SA` | `:groupId` | `200` pending requests |
| `GET` | `/api/join-requests/my` | Auth (any) | — | `200` student's requests |
| `GET` | `/api/join-requests/student-id` | Auth (any) | — | `200 { studentId }` |
| `GET` | `/api/join-requests/admin-id` | Auth (any) | — | `200 { adminId }` |

### Leadership Requests (`/api/leadership-requests`)
| Method | Route | Auth / Roles | Params / Query / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/leadership-requests/apply` | Auth / `S, C` (`writeAction`) | Joi `{ group_id, requested_role, request_reason? }` | `201` request + missing role meta |
| `PUT` | `/api/leadership-requests/:requestId/decision` | Auth / `A, SA` (`writeAction`) | Joi `{ status: APPROVED\|REJECTED, decision_reason }` | `200` decision + `group_status` |
| `GET` | `/api/leadership-requests/pending` | Auth / `A, SA` | Query filters | `200` pending requests |
| `GET` | `/api/leadership-requests/group/:groupId/pending` | Auth / `A, SA` | `:groupId` | `200` pending requests for group |
| `GET` | `/api/leadership-requests/my` | Auth / `S, C` | — | `200` my leadership requests |
| `GET` | `/api/leadership-requests/admin/notifications` | Auth / `A, SA` | — | `200` attention summary & missing-leadership groups |

### Group Tier Requests & Phase Tier Changes
| Method | Route | Auth / Roles | Params / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/group-tier-requests/apply` | Auth / `C, A, SA, S` (`writeAction`; svc rejects `S`) | Joi `{ group_id, requested_tier, request_reason? }` | `201` request |
| `PUT` | `/api/group-tier-requests/:requestId/decision` | Auth / `A, SA` (`writeAction`) | Joi `{ status, decision_reason }` | `200` decision |
| `GET` | `/api/group-tier-requests/pending` | Auth / `A, SA` | Query filters | `200` pending requests |
| `GET` | `/api/group-tier-requests/group/:groupId/pending` | Auth / `C, A, SA` | `:groupId` | `200` pending for group |
| `GET` | `/api/group-tier-requests/my` | Auth / `C, A, SA` | — | `200` requests |
| `GET` | `/api/group-tier-requests/admin/notifications` | Auth / `A, SA` | — | `200` pending count summary |
| `GET` | `/api/team-change-tier/phases/:phase_id/preview` | Auth / `A, SA` (`adminHeavyRead`) | `:phase_id` | `200` preview rows |
| `GET` | `/api/team-change-tier/phases/:phase_id` | Auth / `A, SA` (`adminHeavyRead`) | `:phase_id` | `200` applied tier changes |
| `POST` | `/api/team-change-tier/phases/:phase_id/groups/:group_id/apply` | Auth / `A, SA` (`tierApply`) | `{ change_action?: PROMOTE\|DEMOTE }` | `200` applied tier change |
| `GET/POST` | `/api/group-tier-change/phases/:phase_id{/*}` | Auth / `A, SA` | *(Alias of `/api/team-change-tier/*` above)* | `200` |

### Phases (`/api/phases`)
| Method | Route | Auth / Roles | Params / Query / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/phases/create` | Auth / `A, SA` | `{ phase_name, start_date, end_date?, total_working_days?, change_day_number?, start_time?, end_time?, targets?, individual_target? }` | `201` phase |
| `POST` | `/api/phases/:phase_id/targets` | Auth / `A, SA` | `{ targets: [{tier, group_target, individual_target?}], individual_target }` | `200` targets |
| `PUT` | `/api/phases/:phase_id/change-day` | Auth / `A, SA` | `{ change_day \| change_day_number }` | `200` updated phase |
| `PUT` | `/api/phases/:phase_id/settings` | Auth / `A, SA` | `{ phase_name?, end_date?, start_time?, end_time? }` | `200` updated phase |
| `GET` | `/api/phases/recommended-targets` | Auth / `A, SA` | Query: `reference_date?` | `200` recommended targets |
| `GET` | `/api/phases/current` | Auth (any) | — | `200` current phase (30s cached) |
| `GET` | `/api/phases/` | Auth (any) | — | `200` all phases |
| `GET` | `/api/phases/working-days/preview` | Auth (any) | Query: `start_date, end_date, total_working_days?, change_day_number?` | `200` working day breakdown |
| `GET` | `/api/phases/:phase_id` | Auth (any) | `:phase_id` | `200` phase |
| `GET` | `/api/phases/:phase_id/targets` | Auth (any) | `:phase_id` | `200` tier & individual targets |
| `GET` | `/api/phases/:phase_id/is-change-day` | Auth (any) | `:phase_id` | `200 { is_change_day, ... }` |

### Eligibility, Group Points & Activity Points Write
| Method | Route | Auth / Roles | Params / Query / Body | Response / Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/eligibility/base-points` | Auth / `A, SA` (`writeAction`) | Joi `{ student_id, points, reason, activity_date?, activity_at? }` | `201` record |
| `GET` | `/api/eligibility/base-points/:student_id` | Auth / `A, SA, C` | `:student_id` | `200` total & history |
| `GET` | `/api/eligibility/admin/student-overview` | Auth / `A, SA` (`adminHeavyRead`) | Query: `q, department, year, phase_id, status, page, limit` | `200` paginated students |
| `GET` | `/api/eligibility/admin/student-profile/:student_id` | Auth / `A, SA` | `:student_id` | `200` detailed student profile |
| `GET` | `/api/eligibility/leaderboards` | Auth / `S, C, A, SA` (`adminHeavyRead`) | Query: `phase_id, tier, include, exclude_group_status, limit` *(Bug if `phase_id` set!)* | `200 { students, groups }` |
| `GET` | `/api/eligibility/my-dashboard-summary` | Auth / `S, C` | — | `200` student dashboard summary |
| `GET` | `/api/eligibility/individual/me/history` | Auth / `S, C` | — | `200` eligibility history |
| `GET` | `/api/eligibility/phases/:phase_id/groups/:group_id/summary` | Auth / `S, C, A, SA` | `:phase_id, :group_id` | `200` group eligibility summary |
| `POST` | `/api/eligibility/phases/:phase_id/evaluate` | Auth / `A, SA` (`heavyEvaluation`) | `:phase_id`, `{ force? }` | `200` evaluation result |
| `PUT` | `/api/eligibility/phases/:phase_id/individual/:student_id/override` | Auth / `A, SA` | Joi `{ is_eligible, reason_code }` | `200` override result |
| `PUT` | `/api/eligibility/phases/:phase_id/group/:group_id/override` | Auth / `A, SA` | Joi `{ is_eligible, reason_code }` | `200` override result |
| `GET` | `/api/eligibility/phases/:phase_id/individual` | Auth / `A, SA, C` | `:phase_id` | `200` individual eligibility rows |
| `GET` | `/api/eligibility/phases/:phase_id/group` | Auth / `A, SA, C` | `:phase_id` | `200` group eligibility rows |
| `GET` | `/api/eligibility/phases/:phase_id/individual/me` | Auth / `S, C` | `:phase_id` | `200` my phase eligibility |
| `GET` | `/api/group-points/` | Auth / `A, SA` | Query filters | `200` ledger rows |
| `GET` | `/api/group-points/total` | Auth / `A, SA` | Query: `group_id, ...` | `200` total points |
| `GET` | `/api/group-points/:groupPointId` | Auth / `A, SA` | `:groupPointId` | `200` row |
| `POST` | `/api/group-points/` | Auth / `A, SA` | Joi `{ student_id, group_id, membership_id, points, created_at? }` | `201` row |
| `GET` | `/api/activity-points-write/logs` | Auth / `A, SA` (`adminHeavyRead`) | Query: `page, limit, sync_type, student_id, group_id, phase_id` | `200` paginated sync logs |

### Events, Teams, Hubs, Sections & Targets
| Method | Route | Auth / Roles | Notes |
| --- | --- | --- | --- |
| `GET/POST/PUT/DELETE` | `/api/events`, `/api/events/:id`, `/:id/{activate,close,archive}` | Auth; Reads: `A, SA, S, C`; Writes: `A, SA` | Full event & multi-round management |
| `GET/POST/PUT/DELETE` | `/api/teams/*` (and alias `/api/event-groups/*`) | Auth; Reads: `A, SA, S, C` (`/memberships` Admin only; `/my-memberships` `S, C`); Student writes (`writeAction`): `POST /event/:eventId`, `POST /event/:eventId/individual-registration`, `POST /:id/join`; Admin writes: `POST/PUT/DELETE` + `PUT /:id/round-progress`; Leave: `DELETE /memberships/:membershipId` (`A, SA, S, C`) | Regular teams (`TEAM`) & event groups (`EVENT`) |
| `POST/PUT/GET` | `/api/event-join-requests/*` (and alias `/api/event-group-join-requests/*`) | `POST /apply` (`S, C`, `writeAction`), `PUT /:requestId/decision` (`S, C, A, SA`, `writeAction`), `GET /team/:teamId/pending`, `GET /my` (`S, C`) | Event group join workflow |
| `GET/PUT` | `/api/event-team-invitations/my`, `PUT /:invitationId/respond` | Auth / `S, C` (`writeAction` on respond) | Event team invitations |
| `GET/POST/PUT/DELETE` | `/api/hubs/*` | Reads: `A, SA, S, C`; Student `POST /:id/join` (`writeAction`); `DELETE /memberships/:membershipId` (`A, SA, S, C`); Admin CRUD & status | Technical hubs & 2-2-2 priority quotas |
| `GET/POST/PUT/DELETE` | `/api/sections/*` | Reads: `A, SA, S, C`; `POST /:id/join` (`S, C`); Admin CRUD/memberships | Section sub-teams (`team_type='SECTION'`) |
| `GET/PUT` | `/api/team-targets/`, `/:teamId` | Auth / `A, SA` | Target member counts (`target_member_count >= 1`) |

### On-Duty, System Config, Audit, Metrics & Support
| Method | Route | Auth / Roles | Notes |
| --- | --- | --- | --- |
| `GET/POST/PUT` | `/api/on-duty/admin/events`, `/admin/events/:eventId/teams`, `/`, `/my`, `/team/:teamId`, `POST /team/:teamId/apply` (`onDutyUpload`), `PUT /:id/review` | Reads/apply: `S, C` (team Captain/Vice-Captain); Admin endpoints & review: `A, SA` | Base64 proof upload & 3-tier OD review |
| `GET/POST/PUT/DELETE` | `/api/system-config/{policy,incubation,holidays,holidays/:id}` | Auth / `A, SA` | Policy, incubation days, holiday calendar |
| `GET` | `/api/audit-logs/` | Auth / `A, SA` (`adminHeavyRead`) | Paginated + search across actor/entity/action |
| `GET` | `/api/system-metrics/summary` | Auth / `A, SA` (`adminHeavyRead`) | User totals, DB pool metrics, Socket.IO counts |
| `POST` | `/api/support/chat` | Auth (any, `supportChat`) | `{ message, history? }` -> `{ reply, mode, triage, ticket }` |
| `GET` | `/api/support/suggestions` | Auth (any, `supportSuggestions`) | Role-tailored suggested prompts |
| `GET` | `/api/support/my-tickets` | Auth (any) | User's escalated support tickets |
| `GET/PATCH` | `/api/support/tickets`, `/tickets/:ticketId` | Auth / `A, SA` | Admin support triage queue & status updates |

---

## 2. Proposed Endpoints (Not Implemented Today) `[Proposed]`

Do **not** call these until implemented and approved:
- `GET /api/health` / `GET /api/readyz` — Readiness probe checking DB & Redis connectivity.
- `GET /api/on-duty/proofs/:filename` — Authenticated file streaming replacing unauthenticated static `/uploads/*`.
