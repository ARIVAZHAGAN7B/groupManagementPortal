# Docker & Containerization Standards

> **Source of Truth:** [docker-compose.yml](file:///home/arivu/groupManagementPortal/docker-compose.yml), [server/Dockerfile](file:///home/arivu/groupManagementPortal/server/Dockerfile), [client/Dockerfile](file:///home/arivu/groupManagementPortal/client/Dockerfile), [client/nginx.conf](file:///home/arivu/groupManagementPortal/client/nginx.conf).

---

## 1. Current Container Topology [Verified]

`docker-compose.yml` orchestrates 4 services:
1. **`mysql` (`mysql:8.0`):** Port `3306`, persistent volume `mysql_data`, healthcheck via `mysqladmin ping`.
2. **`redis` (`redis:7-alpine`):** Port `6379`, healthcheck via `redis-cli ping`.
3. **`server` (`server/Dockerfile`):**
   - Base image `node:20-alpine`.
   - Installs production dependencies (`npm install --omit=dev`).
   - Runs `npm run start:cluster` (`node cluster.js`, default `WEB_CONCURRENCY=4`) on port `5000`.
   - `depends_on` both `mysql` and `redis` (`condition: service_healthy`).
4. **`client` (`client/Dockerfile`):**
   - Multi-stage build: `node:20-alpine` builder runs `npm run build` with `ARG VITE_API_BASE_URL=""` -> `nginx:1.27-alpine` serves `/usr/share/nginx/html` on port `80`.
   - `client/nginx.conf` configures SPA fallback (`try_files $uri $uri/ /index.html`), `gzip`, and reverse proxies `/api/` (`limit_req 60r/s burst=120`), `/socket.io/` (WebSocket upgrade + `20r/s burst=40`), and `/uploads/` to `http://server:5000`.

---

## 2. Verified Container Gaps & Operational Standards [Verified + Proposed]

1. **Missing `server/uploads` Persistent Volume (`docker-compose.yml`):** `docker-compose.yml` defines a volume for `mysql_data` only — uploaded OD proofs in `/app/uploads/on-duty-proofs/` inside the `server` container are ephemeral across container recreation! Add a named volume for `/app/uploads` `[Proposed]`.
2. **Missing Schema Parity on Fresh Docker Boot:** Because `server.js` runs `runMigrations()` (`knex migrate:latest`), which omits 4 schema files (`hub`, `eventTeamInvitation`, `onDuty`, `activityPointsWrite`) and 5 indexes, fresh Docker deployments must currently also run `docker compose exec server npm run schema:apply` and `npm run indexes:apply` until migrations are unified!
3. **Non-Root Container User `[Proposed]`:** Both `server/Dockerfile` and `client/Dockerfile` currently run as default container user (`root` for Node); adding a non-root `USER node` in `server/Dockerfile` is recommended.
4. **Never commit `.env` or secrets into Docker images** — verify `.dockerignore` in both `server/` and `client/` excludes `node_modules`, `.env`, and `.git`.
