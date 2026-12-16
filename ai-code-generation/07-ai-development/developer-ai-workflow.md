# Developer AI Workflow Guide

Practical guide for human engineers collaborating with AI coding tools (Cursor, Claude Code, Antigravity, Copilot, Codex) in `groupManagementPortal`.

---

## 1. Before Prompting an AI Agent

1. Check [11-project-planning/known-limitations.md](../11-project-planning/known-limitations.md) and [technical-debt.md](../11-project-planning/technical-debt.md) so you don't ask the AI to build on a broken assumption (e.g., `eligibility.repository.js` phase-filtered leaderboard bug or missing Knex migration tables).
2. Point your AI tool at [AI_INSTRUCTIONS.md](../AI_INSTRUCTIONS.md) as its system/context entry point.
3. State clearly whether you are asking for **analysis only** or **implementation**.

## 2. Reviewing the AI's Pre-Implementation Plan

Before letting the AI edit files, verify its Pre-Implementation Checklist answers:
- Did it identify the right existing files (`server/modules/<domain>/`, `client/src/service/<domain>.api.js`)?
- Is it reusing existing UI primitives (`AdminWorkspaceHero`, `Card`, `StatusBadge`, `AdminPaginationBar`)?
- Did it account for transactions (`FOR UPDATE`), `cacheService.delPrefix(...)`, `auditService.logActionSafe`, and `REALTIME_EVENTS`?
- If a DB change is needed, did it propose a new Knex migration rather than raw SQL edits?

## 3. Verifying the Output Locally

After the AI finishes editing, run:
```bash
# Backend unit & Supertest API tests
cd server && npm test

# Frontend ESLint & production Vite bundle
cd client && npm run lint && npm run build
```
*(Reminder: `client/eslint.config.js` currently skips `.ts`/`.tsx` files; review any TypeScript edits manually until `tsconfig.json` is added.)*

## 4. Keeping `ai-code-generation/` Current

Documentation drifts if treated as write-once. Whenever a PR merges that adds/changes:
- Routes or payloads -> update `04-api/api-contracts.md`.
- Tables, columns, or indexes -> update `03-database/schema-reference.md` and `relationships-and-constraints.md`.
- Reusable UI components or tokens -> update `05-ui-ux/component-guidelines.md` or `design-tokens.md`.
- Resolved or newly discovered debt -> update `11-project-planning/technical-debt.md`.
