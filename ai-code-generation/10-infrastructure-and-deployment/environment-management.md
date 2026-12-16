# Environment Management

> **Source of Truth:** [server/config/env.js](file:///home/arivu/groupManagementPortal/server/config/env.js), [server/.env.example](file:///home/arivu/groupManagementPortal/server/.env.example), [client/.env.example](file:///home/arivu/groupManagementPortal/client/.env.example), [docker-compose.yml](file:///home/arivu/groupManagementPortal/docker-compose.yml).

---

## 1. Server Environment Variables (`server/.env`) [Verified]

`server/config/env.js` **validates required variables at import/startup** and throws immediately if missing or malformed!

### Required Variables (App Crashes on Startup if Missing)
| Variable | Type / Validation | Local HTTP Dev Value | Production / Docker Note |
| --- | --- | --- | --- |
| `NODE_ENV` | String (`development`/`production`/`test`) | `development` | `production` enables error masking & warns if `COOKIE_SECURE=false` |
| `PORT` | Positive int | `5000` | Exposed port in `server/Dockerfile` |
| `JWT_SECRET` | Non-empty string | Strong random secret | Never commit or reuse fallback secrets |
| `JWT_EXPIRES_IN` | `ms` duration string (`1d`, `12h`) | `1d` | Controls both JWT `exp` and cookie `maxAge` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Host, pos int, strings | `127.0.0.1`, `3306`, `root`, `...`, `group_management_portal` | `mysql` inside `docker-compose.yml` |
| `DB_WAIT_FOR_CONNECTIONS` | Boolean | `true` | — |
| `DB_CONNECTION_LIMIT` | Positive int | `10`–`12` | Multiply by `WEB_CONCURRENCY` <= MySQL `max_connections` |
| `DB_MAX_IDLE` | Positive int | `10`–`12` | — |
| `DB_IDLE_TIMEOUT_MS` | Positive int | `60000` | — |
| `DB_QUEUE_LIMIT` | Non-negative int | `0` (or `100` in Docker) | `100` caps queue memory under saturation |
| `DB_ENABLE_KEEPALIVE` | Boolean | `true` | — |
| `DB_KEEPALIVE_INITIAL_DELAY_MS` | Non-negative int | `0` | — |
| `COOKIE_SAME_SITE` | `lax` \| `strict` \| `none` | **`lax`** | **`none` requires HTTPS (`COOKIE_SECURE=true`)!** |
| `COOKIE_SECURE` | Boolean | **`false`** (for `http://localhost`) | `true` on HTTPS production |
| `PHASE_FINALIZER_CRON_ENABLED` | Boolean | `true` (`false` in unit tests) | Runs on Cluster Worker 1 |
| `PHASE_FINALIZER_CRON` | Valid `node-cron` expression | `*/15 * * * * *` | 6-field (seconds) supported by `node-cron` |
| `HOLIDAY_CACHE_TTL_MS` | Positive int (`>= 1000`) | `300000` | Used by `phase.service.js` |

> **Important `.env.example` & `RENDER-DEPLOYMENT-GUIDE.md` Warnings [Verified]:**
> 1. `server/.env.example` ships `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`, which **breaks auth cookies on local `http://localhost`**. Change to `lax` and `false` for local HTTP dev.
> 2. `docs/RENDER-DEPLOYMENT-GUIDE.md` Step 2 omits 9 of the required `DB_*`, `PHASE_*`, and `HOLIDAY_CACHE_TTL_MS` variables above — booting `server.js` with only the Render guide's table will crash `env.js`.

### Optional & Recommended Variables (`server/config/env.js`, `cluster.js`, `cacheService.js`, `scripts/`)
- `CORS_ALLOWED_ORIGINS`, `FRONTEND_ORIGIN`: Comma-separated origins (at least one **must** be non-empty or `runtime.js:getAllowedOrigins()` throws!).
- `DB_SSL`: Boolean (default `false`; set `true` for managed cloud MySQL like Aiven/TiDB).
- `COOKIE_DOMAIN`: Optional cookie domain override.
- `RATE_LIMIT_ENABLED`: Boolean (default `true`).
- `TRUST_PROXY`: `1` / `true` / `false` / hop count (default `1`).
- `REDIS_URL`: Enables Redis cache, distributed rate limiting, and Socket.IO Redis adapter (omitted from `server/.env.example`!).
- `WEB_CONCURRENCY` / `WORKERS`: Cluster worker count in `server/cluster.js` (default `min(8, cpuCount)`).
- `GEMINI_API_KEY`, `GEMINI_MODEL` (`gemini-3.5-flash`), `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`), `GEMINI_TIMEOUT_MS` (`10000`).
- Script-only: `BOOTSTRAP_ADMIN_{ID,NAME,EMAIL,PASSWORD,ROLE}` (`bootstrapAdmin.js`), `ALLOW_PRODUCTION_DB_RESET` (`resetDatabase.js`).

---

## 2. Client Environment Variables (`client/.env`) [Verified]

- `VITE_API_BASE_URL` (or legacy fallback `VITE_BACKEND_API`): Set to `http://localhost:5000` for local Vite dev (`npm run dev`). Leave empty (`""`) when served via Nginx reverse proxy (`docker-compose.yml` build arg), where `client/src/lib/api.ts` falls back to `window.location.origin`.
