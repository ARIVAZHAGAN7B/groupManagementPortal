# Dependency Management

> **Source of Truth:** [server/package.json](file:///home/arivu/groupManagementPortal/server/package.json), [client/package.json](file:///home/arivu/groupManagementPortal/client/package.json), [server/Dockerfile](file:///home/arivu/groupManagementPortal/server/Dockerfile), [client/Dockerfile](file:///home/arivu/groupManagementPortal/client/Dockerfile).

---

## 1. Package Layout & Lockfiles [Verified]

- **Separate Packages:** `server/` and `client/` each maintain independent `package.json` and `package-lock.json` files (there is no root `package.json` or monorepo workspace).
- **Node Runtime:** Node.js `20` (`node:20-alpine` in Dockerfiles and `node-version: 20` in `.github/workflows/ci.yml`).
- **Server Dependency Note:** `server/package.json` lists many transitive-looking packages directly in `"dependencies"` (e.g., `accepts`, `anymatch`, `body-parser`, `chokidar`, `nodemon`, `send`, `vary`) alongside core runtime libraries (`express`, `mysql2`, `knex`, `redis`, `socket.io`, `@google/genai`, `bcrypt`, `joi`, `jsonwebtoken`, `node-cron`, `uuid`, `compression`, `cors`, `cookie`, `cookie-parser`, `dotenv`, `ms`). `nodemon` is in `dependencies` rather than `devDependencies`.
- **Client Unused Dependencies [Verified]:** `@mui/material` (`^7.3.8`), `@emotion/react` (`^11.14.0`), and `@emotion/styled` (`^11.14.1`) are installed in `client/package.json`, even though `0` files import `@mui/material` (only `@mui/icons-material` is used).

---

## 2. Rules for Adding or Updating Dependencies [Verified + Proposed]

1. **Do not install new npm packages without explicit justification and approval.** Reuse existing stack libraries first:
   - Validation -> `joi` (`server/`)
   - Auth/Crypto -> `jsonwebtoken`, `bcrypt` (`server/`)
   - Scheduling -> `node-cron` or `phaseEndScheduler` (`server/`)
   - HTTP/Caching -> `axios`, `@reduxjs/toolkit`, `client/src/lib/api.ts` (`client/`)
   - UI/Icons -> Tailwind CSS v4 + `@mui/icons-material` (`client/`)
2. **Never add UI component frameworks** (Bootstrap, Ant Design, Chakra, shadcn, `@mui/material` widgets) or extra state managers (Zustand, MobX, React Query) that conflict with existing Tailwind v4 + RTK Query.
3. **Pin/commit `package-lock.json`** in `server/` or `client/` whenever `package.json` changes, and verify `npm ci` / `npm install --omit=dev` (used in `server/Dockerfile`) works cleanly.
4. **Security Auditing:** Run `npm audit --omit=dev` in both `server/` and `client/` when updating dependencies or before releases `[Proposed]`.
5. **Cleanup Opportunity (`[NEEDS DEVELOPER DECISION]`):** Confirm whether `@mui/material`, `@emotion/react`, `@emotion/styled` (and `autoprefixer` / `postcss` if unnecessary under `@tailwindcss/vite`) can be removed from `client/package.json` and `nodemon` moved to `devDependencies` in `server/package.json`.
