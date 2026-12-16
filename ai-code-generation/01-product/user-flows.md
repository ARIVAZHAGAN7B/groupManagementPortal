# User Flows

Complete verified end-to-end user journeys mapped to actual routes, services, and tables.

---

## 1. Authentication & Session Flow [Verified]

```mermaid
sequenceDiagram
    actor U as User (Student / Admin)
    participant FE as LoginPage / AuthContext
    participant API as Express /api/auth
    participant DB as MySQL (users/students/admins)
    participant WS as Socket.IO (/realtime)

    U->>FE: Enter email & password (or select Demo Account)
    FE->>API: POST /api/auth/login (withCredentials: true)
    API->>DB: SELECT active user by email + bcrypt.compare
    DB-->>API: User row / match
    API-->>FE: 200 {role, userId, name, sessionExpiresAt} + HttpOnly cookie "token"
    FE->>WS: connectRealtime() + emit("realtime:sync")
    WS->>DB: getSocketAccessSnapshot(userId)
    WS-->>FE: Join rooms (authenticated, user:*, role:*, student/admins, group:*, team:*)
    FE->>API: GET /api/profile & GET /api/phases/current (RTK Query)
    API-->>FE: Hydrated header & route workspace
```

- **Failure / Expiry Path:** If `/api/auth/me` or any Axios response returns `401`/`403` with `"Not authenticated"` or `"Invalid or expired token"`, `AuthContext.jsx` calls `clearClientCache()`, sets `user = null`, disconnects Socket.IO, resets Redux/RTK Query state (`App.jsx`), and redirects to `/login`.

---

## 2. Student Group Join, Leave & Leadership Journey [Verified]

```mermaid
flowchart TD
    A["Student logs in (/my-group or /groups)"] --> B{"Has active membership?"}
    B -- No --> C["Browse All Groups (/groups)"]
    C --> D["Apply to Group (POST /api/join-requests/apply)"]
    D --> E{"Decided by Group Captain or Admin"}
    E -- "APPROVED (checks vacancy, frozen, rejoin deadline)" --> F["INSERT memberships ACTIVE + syncStudentRooms + broadcast"]
    E -- REJECTED --> G["Request marked REJECTED; student stays ungrouped"]
    F --> H{"Group has >= min_members & leadership?"}
    H -- Yes --> I["Group ACTIVE"]
    B -- Yes --> J["View My Group (/my-group)"]
    J --> K{"Role == MEMBER & group missing leadership?"}
    K -- Yes --> L["Apply Leadership Role (POST /api/leadership-requests/apply)"]
    L --> M["Admin approves (PUT /api/leadership-requests/:id/decision)"]
    M --> N["Update memberships.role + refreshGroupStatusTx"]
    J --> O{"Today == currentPhase.change_day?"}
    O -- Yes --> P["Leave Group (POST /api/membership/leave) -> rejoin_deadline_at set"]
```

---

## 3. Event Registration, Team Formation & On-Duty (OD) Flow [Verified]

1. **Event Setup (Admin):** Admin creates event + multi-round schedule + optional `event_hub_access` (`POST /api/events`).
2. **Event Discovery (Student):** Student views `/events`, clicks event -> `/events/:eventId`.
3. **Registration:**
   - **Individual mode:** Student clicks Register (`POST /api/teams/event/:eventId/individual-registration`), creating an `EVENT` team with 1 `CAPTAIN` membership and incrementing `events.applied_count`.
   - **Team mode:** Captain creates an event team (`POST /api/teams/event/:eventId`) and invites teammates (`event_team_invitations`). Invitees accept/reject on `/requests` (`PUT /api/event-team-invitations/:id/respond`). Alternatively, ungrouped students apply to join an open team (`POST /api/event-join-requests/apply`), approved by Captain/Admin.
4. **On-Duty (OD) Submission & Approval (Offline Rounds):**
   - Team `CAPTAIN` or `VICE_CAPTAIN` uploads base64 shortlist proof (when `od_proof_required = true`) via `POST /api/on-duty/team/:teamId/apply`.
   - File saved to `server/uploads/on-duty-proofs/`, row inserted in `on_duty_requests`.
   - Admin opens `/on-duty-management` or `/on-duty-requests`, sets `faculty_status`, `hod_status`, and `admin_status` (`PUT /api/on-duty/:id/review`).
   - When `admin_status = 'APPROVED'` (requiring both Faculty & HOD approved), `teams.rounds_cleared` advances automatically.

---

## 4. Operational Phase & Eligibility Lifecycle [Verified]

```mermaid
sequenceDiagram
    participant Admin
    participant PhaseAPI as /api/phases
    participant Scheduler as Worker 1 Scheduler / Cron
    participant Finalizer as phase.finalization.js
    participant Elig as eligibility.service.js
    participant Rank as membership.service.js
    participant WS as Socket.IO

    Admin->>PhaseAPI: POST /api/phases/create (dates, change_day, targets)
    PhaseAPI->>Scheduler: syncPhaseEndSchedule(phase) -> phase_end_jobs
    PhaseAPI->>WS: broadcastPhaseChanged (PHASE_CREATED)
    Note over Admin,Elig: During phase: Admin records base points -> dual-written to group_points
    Scheduler->>Finalizer: Phase end_date + end_time reached -> completePhaseWithEvaluation(phaseId)
    Finalizer->>Elig: evaluatePhaseEligibility(phaseId) -> snapshots + multiplier bonuses
    Finalizer->>Rank: syncPendingGroupRankReviews() -> every 5th phase updates group_rank
    Finalizer->>WS: delPrefix("leaderboard:", "phases:") + broadcast PHASE_COMPLETED
    Admin->>PhaseAPI: Optional post-phase Tier Change (/api/team-change-tier)
```

---

## 5. AI Support & Escalation Flow [Verified]

1. User opens `<SupportChatWidget />` FAB or `/support` and clicks a suggested prompt (`GET /api/support/suggestions`) or types a query (`POST /api/support/chat`).
2. Backend (`support.service.js`) loads live user & global DB context.
3. If `GEMINI_API_KEY` is configured, calls Gemini (`gemini-3.5-flash` -> fallback `gemini-3.5-flash-lite`) with JSON schema `TRIAGE_RESPONSE_SCHEMA`; otherwise runs deterministic DB engine.
4. Low-confidence escalations (`< 0.65`) are downgraded to `NEEDS_CLARIFICATION` (self-service reply).
5. High-confidence escalations (`NEEDS_ADMIN_REVIEW`, `NEEDS_HOD_OR_FACULTY`, `BUG_REPORT`) create or append to a 24h-deduplicated ticket in `support_triage_tickets` and emit `realtime:admin-notifications` to admins at `/support-triage`.
