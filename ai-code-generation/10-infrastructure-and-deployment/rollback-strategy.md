# Rollback Strategy

> **Status:** Current migration rollback limitations are **Verified**; operational rollback procedures are `[Proposed]`.

---

## 1. Application Code Rollback [Verified + Proposed]

- **Stateless Backend & Frontend:** Rolling back application code (reverting git commit / redeploying previous Docker image tag) is safe provided any recent database schema change was **additive and backward-compatible**.
- **Cluster Restart:** `server/cluster.js` catches `SIGINT`/`SIGTERM` and kills worker processes cleanly (`cluster.js:24-33`).

---

## 2. Database Migration Rollback Reality [Verified]

- **Initial migration cannot roll back:** `server/migrations/20260401000000_initial_schema.js:38-40` throws `"Initial schema migration cannot be rolled back automatically."`.
- **MySQL DDL Auto-Commit:** `CREATE TABLE`, `ALTER TABLE`, and `DROP INDEX` statements in MySQL commit implicitly (`exports.config = { transaction: false }`).
- **Mandatory Safe-Schema Rules (`[Proposed]`):**
  1. Make all schema changes **expand-and-contract** (add nullable columns / new tables first; drop deprecated columns in a later release after old app code is retired).
  2. Take a MySQL snapshot (`mysqldump` or managed DB backup) before applying destructive schema changes or running `resetDatabase.js`.
  3. Never run `npm run schema:reset` in production (`resetDatabase.js` explicitly blocks `NODE_ENV=production` unless `ALLOW_PRODUCTION_DB_RESET=true`).
  4. Write explicit `down(knex)` handlers on all new reversible migrations (`20261211000000_support_triage_tickets.js` demonstrates `DROP TABLE IF EXISTS`).
