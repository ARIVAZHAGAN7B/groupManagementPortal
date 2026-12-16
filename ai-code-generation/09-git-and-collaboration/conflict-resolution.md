# Conflict Resolution & Rollback Practices

---

## 1. Resolving Merge Conflicts `[Proposed]`

1. **Rebase / merge latest `main` into your feature branch** before opening or updating a PR:
   ```bash
   git fetch origin main
   git rebase origin/main   # or git merge origin/main
   ```
2. **High-Conflict Shared Files — Resolution Rules:**
   - `server/app.js`: Preserve all existing `app.use(...)` route mounts and keep global `rateLimiters.globalApi` before route mounts and 404/error handlers at the bottom.
   - `client/src/admin/adminRoutes.jsx` / `studentRoutes.jsx`: Keep all `React.lazy` routes and legacy `<Navigate>` redirects intact; keep catch-all `path="*"` last.
   - `client/src/lib/api.ts`: Merge `CLIENT_CACHE_TAGS` alphabetically without dropping existing tags.
   - `server/migrations/*`: If two branches added migrations, both timestamped files can coexist if non-conflicting; re-verify chronological ordering with `npm run migrate:status` and test on a clean DB.
   - `package-lock.json`: Never hand-edit conflict markers in lockfiles — accept one side or delete and regenerate via `npm install --package-lock-only` in `server/` or `client/`.
3. **Re-run all checks** (`server test`, `client lint`, `client build`) after resolving any conflict.

---

## 2. Git-Level Rollback Practices `[Proposed]`

- **Revert faulty merged PRs on `main`** using `git revert -m 1 <merge_commit_sha>` (preferred over force-pushing `main`).
- **Database Caution:** Because `server/migrations/20260401000000_initial_schema.js` throws on `down()` and MySQL DDL auto-commits, reverting a migration commit requires either a forward-fix migration or restoring from a DB backup (see [rollback-strategy.md](../10-infrastructure-and-deployment/rollback-strategy.md)).
