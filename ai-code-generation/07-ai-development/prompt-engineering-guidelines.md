# Prompt Engineering Guidelines for Developers

How developers on `groupManagementPortal` should prompt AI coding tools for predictable, convention-compliant output.

---

## 1. Standard Prompt Structure

Every feature or bugfix prompt should specify:
1. **Context Pointer:** *"Follow `ai-code-generation/AI_INSTRUCTIONS.md` and read the relevant docs in `ai-code-generation/` before editing."*
2. **Target Persona & Scope:** Which role (`STUDENT`, `CAPTAIN`, `ADMIN`, `SYSTEM_ADMIN`) and which layer(s) (DB migration, backend module, frontend service/page).
3. **Exact Business Rules & Edge Cases:** Explicit limits, status transitions, Change Day / Freeze / Capacity checks, or reference to `01-product/business-rules.md`.
4. **Reuse Directives:** Name existing UI primitives (`Card`, `AdminWorkspaceHero`, `AdminPaginationBar`, `StatusBadge`), services (`systemConfigService`, `auditService`), or `sharedApi` queries to reuse.
5. **Verification Criteria:** Which commands (`npm --prefix server test`, `npm --prefix client run lint`, `npm --prefix client run build`) must pass after editing.

---

## 2. Example High-Precision Prompt Template

```text
Follow ai-code-generation/AI_INSTRUCTIONS.md.
Read ai-code-generation/01-product/business-rules.md, 04-api/api-contracts.md, and 05-ui-ux/component-guidelines.md first.

Task: [Describe feature or bugfix clearly]
Persona / Roles Allowed: [e.g., ADMIN, SYSTEM_ADMIN]
Backend Impact: [Module name, endpoint path, Joi validation, transaction/lock needs, cache invalidation, audit log, realtime event]
Frontend Impact: [Service wrapper in client/src/service/, page/component path, reuse AdminWorkspaceHero/Card/StatusBadge/AdminPaginationBar with explicit dark: classes]

Constraints:
- Do not modify unrelated modules.
- Present your Pre-Implementation Checklist before editing code.
- Run server tests, client lint, and client build after implementation and report exact outputs.
```

---

## 3. Anti-Patterns in Developer Prompts (Avoid)

- **Vague UI requests:** *"Make a nice modern dashboard page"* -> causes AI to invent colors, install MUI/icon libs, or bypass `AdminWorkspaceHero`/`Card`/`dark:` tokens.
- **Unanchored API requests:** *"Add a backend endpoint for X"* -> without specifying `04-api/`, AI may skip `authenticate`, `authorize`, `rateLimiters`, Joi validation, or audit logging.
- **Blind bugfix requests:** *"Fix leaderboard bug"* -> without pointing to `eligibility.repository.js:1406`, AI may patch the wrong layer.
