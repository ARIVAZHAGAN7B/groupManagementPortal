# Future Improvements

> **Status:** `[Proposed]` — Non-urgent enhancements to consider after Phase 1–3 stabilization items in [implementation-roadmap.md](./implementation-roadmap.md).

---

1. **OpenAPI 3.1 Specification Generation:** Generate live Swagger/OpenAPI docs from Joi validation schemas and route definitions so frontend services and external consumers have typed contracts.
2. **Structured Logging & Request Correlation:** Adopt `pino` with request-ID correlation across Express workers, Socket.IO, and background jobs, and populate `systemMetrics` telemetry counters.
3. **Object Storage & Signed URLs:** Offload `server/uploads/on-duty-proofs/` to S3/MinIO/R2 with short-lived signed URLs or authenticated proxy streaming.
4. **Dedicated Worker Queue:** Extract `phaseEndScheduler`, `phaseFinalization.cron`, and bulk student seeding into a dedicated worker service/queue when dataset size outgrows Worker-1 in-process execution.
5. **Automated Test Expansion:** Add MySQL testcontainer integration tests in CI, Vitest + React Testing Library for client utils/components, and Playwright E2E smoke tests.
6. **Frontend Architecture Cleanup:** Complete TypeScript migration (or standardize on `.jsx` + JSDoc), remove `@mui/material` / `@emotion/*` unused dependencies, retire legacy Redux slices in favor of RTK Query, and eliminate `App.css` `!important` overrides.
7. **Shared Actor Lookup Service:** Consolidate duplicated `getStudentIdByUserId` / `getAdminIdByUserId` helpers across 11 backend modules into one shared repository/service (`[NEEDS DEVELOPER DECISION]`).
