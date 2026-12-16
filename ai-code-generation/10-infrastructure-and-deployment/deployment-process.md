# Deployment Process

> **Source of Truth:** [docker-compose.yml](file:///home/arivu/groupManagementPortal/docker-compose.yml), [server/server.js](file:///home/arivu/groupManagementPortal/server/server.js), [docs/RENDER-DEPLOYMENT-GUIDE.md](file:///home/arivu/groupManagementPortal/docs/RENDER-DEPLOYMENT-GUIDE.md), [README.md](file:///home/arivu/groupManagementPortal/README.md).

---

## 1. Docker Compose Deployment (Single-Host / VM) [Verified]

1. Configure environment variables (`JWT_SECRET`, `DB_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_ORIGIN`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `GEMINI_API_KEY`, `WEB_CONCURRENCY`).
2. Build and start stack:
   ```bash
   docker compose up --build -d
   ```
3. **First-Time Database Initialization (Critical Workaround [Verified]):**
   Because `server.js` startup `runMigrations()` omits 6 tables (`hubs`, `hub_membership`, `event_hub_access`, `event_team_invitations`, `on_duty_requests`, `activity_points_write_log`) and 5 indexes:
   ```bash
   docker compose exec server npm run schema:apply
   docker compose exec server npm run indexes:apply
   ```
4. **Bootstrap Initial Admin:**
   ```bash
   docker compose exec -e BOOTSTRAP_ADMIN_ID=ADM001 -e BOOTSTRAP_ADMIN_NAME="System Admin" \
     -e BOOTSTRAP_ADMIN_EMAIL=admin@example.com -e BOOTSTRAP_ADMIN_PASSWORD="<strong-pass>" \
     -e BOOTSTRAP_ADMIN_ROLE=SYSTEM_ADMIN server npm run admin:bootstrap
   ```

---

## 2. Cloud / PaaS Deployment Notes (e.g., Render / Cloud MySQL) [Verified]

If deploying `server/` (Web Service) and `client/` (Static Site) separately as described in [docs/RENDER-DEPLOYMENT-GUIDE.md](file:///home/arivu/groupManagementPortal/docs/RENDER-DEPLOYMENT-GUIDE.md):
- **Do NOT follow the Render guide's Step 2 env table verbatim** — it omits 9 required env vars enforced by `server/config/env.js`. Include **all** required vars from [environment-management.md](./environment-management.md).
- Set `DB_SSL=true` for managed MySQL (Aiven/TiDB).
- Set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` when frontend and backend live on different origins, and configure `CORS_ALLOWED_ORIGINS` + `FRONTEND_ORIGIN` to the exact HTTPS frontend origin.
- Set `VITE_API_BASE_URL` at **build time** (`npm run build`) on the static client.
- Persist `server/uploads/on-duty-proofs/` (Render persistent disk or S3 `[Proposed]`), otherwise OD proofs are lost on redeploy.
