# Known Limitations

Verified architectural and operational limitations in the current system.

---

1. **Single-Host Local File Storage for OD Proofs:** `onDuty.service.js` writes proofs to `server/uploads/on-duty-proofs/` on local container/host disk (`docker-compose.yml` lacks a named volume for `/app/uploads`). Multi-server horizontal scaling will fail to serve proofs across instances until object storage (S3/R2) is adopted.
2. **Rejoin Deadline Ignores Holidays:** `membership.service.js:getNextWorkingDay` skips Saturday and Sunday when computing next-working-day rejoin deadlines, but does **not** consult the `holidays` table.
3. **Event Hub Quota Check Is Bypassed:** `eventHubEligibility.service.js:ensureStudentMeetsHubQuotaForParticipation` calculates whether a student meets the 2-2-2 hub priority quota and returns `{ bypassed: true }` without enforcing it (`[NEEDS DEVELOPER DECISION]`).
4. **Leaderboard Limit Hard-Capped at 100:** `eligibility.service.js` parses `limit=all` (`10000`), but `eligibility.repository.js` clamps `safeLimit` to `Math.min(..., 100)`.
5. **No Frontend Automated Tests or E2E Suite:** Only backend Jest/Supertest suites (mocking `db`) and frontend ESLint/Vite build checks run in CI.
6. **System Metrics Telemetry Uninstrumented:** `GET /api/system-metrics/summary` returns `null` for `api_usage_per_hour`, `error_rate`, and `failed_operations`.
7. **Unwired Backend Capabilities:** `/api/sections`, `/api/group-points`, `/api/activity-points-write/logs`, `POST /api/groups/switch`, and `PUT /api/groups/:id/application-settings` exist on the server with no corresponding frontend UI.
8. **Student Captain Cannot Self-Service Group Settings/Switch:** Due to missing frontend wrappers and `CAPTAIN`-only route guards on `PUT /api/groups/:id/application-settings`, `PUT /api/membership/group/:groupId/rank-rules`, and `GET /api/group-tier-requests/my`.
