# AI-First Engineering Documentation System (`ai-code-generation/`)

---

## 1. Purpose & Audience

This directory is the **single source of truth** for engineers and AI coding agents working on **GM Portal (Group Management Portal)**. It captures the verified product behavior, system architecture, database schema, API contracts, UI/UX design system, engineering standards, testing expectations, and deployment practices directly from the repository source code.

**Who should use this:**
- Human developers (onboarding, feature design, bug investigation, code reviews).
- AI coding agents (Antigravity, Claude Code, Cursor, Codex, Copilot) generating or modifying code.
- Tech leads & reviewers checking architectural, security, and UI consistency.

---

## 2. Directory Map

| Directory / File | Contents |
| --- | --- |
| [AI_INSTRUCTIONS.md](./AI_INSTRUCTIONS.md) | **Mandatory entry point for all AI coding agents** (rules, pre/post checklists, traps). |
| [01-product/](./01-product/) | [product-overview.md](./01-product/product-overview.md), [functional-requirements.md](./01-product/functional-requirements.md), [non-functional-requirements.md](./01-product/non-functional-requirements.md), [user-roles-and-permissions.md](./01-product/user-roles-and-permissions.md), [business-rules.md](./01-product/business-rules.md), [user-flows.md](./01-product/user-flows.md) |
| [02-architecture/](./02-architecture/) | [current-system-architecture.md](./02-architecture/current-system-architecture.md), [target-system-architecture.md](./02-architecture/target-system-architecture.md), [frontend-architecture.md](./02-architecture/frontend-architecture.md), [backend-architecture.md](./02-architecture/backend-architecture.md), [folder-structure.md](./02-architecture/folder-structure.md), [module-responsibilities.md](./02-architecture/module-responsibilities.md), [data-flow.md](./02-architecture/data-flow.md), [architecture-decisions.md](./02-architecture/architecture-decisions.md) |
| [03-database/](./03-database/) | [database-overview.md](./03-database/database-overview.md), [entity-relationship.md](./03-database/entity-relationship.md), [schema-reference.md](./03-database/schema-reference.md), [relationships-and-constraints.md](./03-database/relationships-and-constraints.md), [indexing-and-query-guidelines.md](./03-database/indexing-and-query-guidelines.md), [migration-guidelines.md](./03-database/migration-guidelines.md) |
| [04-api/](./04-api/) | [api-standards.md](./04-api/api-standards.md), [api-contracts.md](./04-api/api-contracts.md), [authentication-and-authorization.md](./04-api/authentication-and-authorization.md), [validation-standards.md](./04-api/validation-standards.md), [error-handling.md](./04-api/error-handling.md), [api-versioning.md](./04-api/api-versioning.md) |
| [05-ui-ux/](./05-ui-ux/) | [design-system.md](./05-ui-ux/design-system.md), [design-tokens.md](./05-ui-ux/design-tokens.md), [component-guidelines.md](./05-ui-ux/component-guidelines.md), [page-layout-standards.md](./05-ui-ux/page-layout-standards.md), [responsive-design.md](./05-ui-ux/responsive-design.md), [accessibility.md](./05-ui-ux/accessibility.md), [interaction-patterns.md](./05-ui-ux/interaction-patterns.md) |
| [06-engineering-standards/](./06-engineering-standards/) | [coding-standards.md](./06-engineering-standards/coding-standards.md), [naming-conventions.md](./06-engineering-standards/naming-conventions.md), [component-design-principles.md](./06-engineering-standards/component-design-principles.md), [error-and-logging-standards.md](./06-engineering-standards/error-and-logging-standards.md), [dependency-management.md](./06-engineering-standards/dependency-management.md), [security-guidelines.md](./06-engineering-standards/security-guidelines.md), [performance-guidelines.md](./06-engineering-standards/performance-guidelines.md) |
| [07-ai-development/](./07-ai-development/) | [ai-code-generation-workflow.md](./07-ai-development/ai-code-generation-workflow.md), [context-management.md](./07-ai-development/context-management.md), [prompt-engineering-guidelines.md](./07-ai-development/prompt-engineering-guidelines.md), [feature-implementation-workflow.md](./07-ai-development/feature-implementation-workflow.md), [code-review-guidelines.md](./07-ai-development/code-review-guidelines.md), [prohibited-ai-practices.md](./07-ai-development/prohibited-ai-practices.md), [developer-ai-workflow.md](./07-ai-development/developer-ai-workflow.md) |
| [08-testing-and-quality/](./08-testing-and-quality/) | [testing-strategy.md](./08-testing-and-quality/testing-strategy.md), [unit-testing.md](./08-testing-and-quality/unit-testing.md), [integration-testing.md](./08-testing-and-quality/integration-testing.md), [end-to-end-testing.md](./08-testing-and-quality/end-to-end-testing.md), [regression-testing.md](./08-testing-and-quality/regression-testing.md), [performance-testing.md](./08-testing-and-quality/performance-testing.md), [quality-gates.md](./08-testing-and-quality/quality-gates.md) |
| [09-git-and-collaboration/](./09-git-and-collaboration/) | [branching-strategy.md](./09-git-and-collaboration/branching-strategy.md), [commit-conventions.md](./09-git-and-collaboration/commit-conventions.md), [pull-request-guidelines.md](./09-git-and-collaboration/pull-request-guidelines.md), [code-review-process.md](./09-git-and-collaboration/code-review-process.md), [conflict-resolution.md](./09-git-and-collaboration/conflict-resolution.md) |
| [10-infrastructure-and-deployment/](./10-infrastructure-and-deployment/) | [environment-management.md](./10-infrastructure-and-deployment/environment-management.md), [docker-standards.md](./10-infrastructure-and-deployment/docker-standards.md), [deployment-process.md](./10-infrastructure-and-deployment/deployment-process.md), [ci-cd-guidelines.md](./10-infrastructure-and-deployment/ci-cd-guidelines.md), [monitoring-and-observability.md](./10-infrastructure-and-deployment/monitoring-and-observability.md), [rollback-strategy.md](./10-infrastructure-and-deployment/rollback-strategy.md) |
| [11-project-planning/](./11-project-planning/) | [implementation-roadmap.md](./11-project-planning/implementation-roadmap.md), [technical-debt.md](./11-project-planning/technical-debt.md), [known-limitations.md](./11-project-planning/known-limitations.md), [future-improvements.md](./11-project-planning/future-improvements.md) |

---

## 3. Recommended Reading Sequences

### 1. New Developers
1. [01-product/product-overview.md](./01-product/product-overview.md) & [user-flows.md](./01-product/user-flows.md)
2. [02-architecture/current-system-architecture.md](./02-architecture/current-system-architecture.md) & [folder-structure.md](./02-architecture/folder-structure.md)
3. [10-infrastructure-and-deployment/environment-management.md](./10-infrastructure-and-deployment/environment-management.md)
4. [06-engineering-standards/coding-standards.md](./06-engineering-standards/coding-standards.md)
5. [11-project-planning/known-limitations.md](./11-project-planning/known-limitations.md) & [technical-debt.md](./11-project-planning/technical-debt.md)

### 2. Frontend Developers
1. [02-architecture/frontend-architecture.md](./02-architecture/frontend-architecture.md)
2. [05-ui-ux/design-system.md](./05-ui-ux/design-system.md) & [design-tokens.md](./05-ui-ux/design-tokens.md)
3. [05-ui-ux/component-guidelines.md](./05-ui-ux/component-guidelines.md), [page-layout-standards.md](./05-ui-ux/page-layout-standards.md), [interaction-patterns.md](./05-ui-ux/interaction-patterns.md)
4. [05-ui-ux/responsive-design.md](./05-ui-ux/responsive-design.md) & [accessibility.md](./05-ui-ux/accessibility.md)
5. [04-api/api-contracts.md](./04-api/api-contracts.md) & [06-engineering-standards/component-design-principles.md](./06-engineering-standards/component-design-principles.md)

### 3. Backend Developers
1. [02-architecture/backend-architecture.md](./02-architecture/backend-architecture.md) & [module-responsibilities.md](./02-architecture/module-responsibilities.md)
2. [01-product/business-rules.md](./01-product/business-rules.md) & [user-roles-and-permissions.md](./01-product/user-roles-and-permissions.md)
3. [04-api/](./04-api/) (`api-standards.md`, `api-contracts.md`, `authentication-and-authorization.md`, `validation-standards.md`, `error-handling.md`)
4. [06-engineering-standards/security-guidelines.md](./06-engineering-standards/security-guidelines.md) & [performance-guidelines.md](./06-engineering-standards/performance-guidelines.md)
5. [08-testing-and-quality/unit-testing.md](./08-testing-and-quality/unit-testing.md) & [integration-testing.md](./08-testing-and-quality/integration-testing.md)

### 4. Database Developers
1. [03-database/database-overview.md](./03-database/database-overview.md) & [entity-relationship.md](./03-database/entity-relationship.md)
2. [03-database/schema-reference.md](./03-database/schema-reference.md) & [relationships-and-constraints.md](./03-database/relationships-and-constraints.md)
3. [03-database/indexing-and-query-guidelines.md](./03-database/indexing-and-query-guidelines.md) & [migration-guidelines.md](./03-database/migration-guidelines.md)

### 5. AI Coding Agents
1. **[AI_INSTRUCTIONS.md](./AI_INSTRUCTIONS.md)** *(Mandatory)*
2. [07-ai-development/ai-code-generation-workflow.md](./07-ai-development/ai-code-generation-workflow.md) & [prohibited-ai-practices.md](./07-ai-development/prohibited-ai-practices.md)
3. [07-ai-development/context-management.md](./07-ai-development/context-management.md) -> load task-specific domain docs

### 6. Code Reviewers
1. [07-ai-development/code-review-guidelines.md](./07-ai-development/code-review-guidelines.md)
2. [08-testing-and-quality/quality-gates.md](./08-testing-and-quality/quality-gates.md)
3. [09-git-and-collaboration/code-review-process.md](./09-git-and-collaboration/code-review-process.md) & [pull-request-guidelines.md](./09-git-and-collaboration/pull-request-guidelines.md)

---

## 4. Mandatory Reading by Task Type

| Task Type | Mandatory Documents Before Coding |
| --- | --- |
| **Backend API / Business Logic** | `AI_INSTRUCTIONS.md`, `01-product/business-rules.md`, `01-product/user-roles-and-permissions.md`, `04-api/*`, `06-engineering-standards/security-guidelines.md`, `08-testing-and-quality/unit-testing.md` |
| **Database / Query / Migration** | `AI_INSTRUCTIONS.md`, `03-database/*` |
| **Frontend Page / Component** | `AI_INSTRUCTIONS.md`, `02-architecture/frontend-architecture.md`, `05-ui-ux/*`, `04-api/api-contracts.md` |
| **Bug Fix** | `AI_INSTRUCTIONS.md`, `11-project-planning/technical-debt.md`, `08-testing-and-quality/regression-testing.md`, target domain docs |
| **DevOps / Env / Deploy** | `AI_INSTRUCTIONS.md`, `10-infrastructure-and-deployment/*` |

---

## 5. Handling Conflicts & Maintaining Documentation

- **Documentation vs. Source Code Conflict:**
  - Actual source code (`server/`, `client/`) is the source of truth for **what the system does today**.
  - Legacy files under `docs/` contain known outdated statements (documented in [technical-debt.md](./11-project-planning/technical-debt.md)).
  - If a doc and source code disagree on intended behavior (e.g., whether Faculty must approve OD before HOD, or whether event hub quotas are enforced), **do not guess** — flag it as `[NEEDS DEVELOPER DECISION]` and ask before changing code.
- **How to Use with AI Tools:**
  - Reference `ai-code-generation/AI_INSTRUCTIONS.md` in your prompt or AI tool rules file, follow [07-ai-development/prompt-engineering-guidelines.md](./07-ai-development/prompt-engineering-guidelines.md), and require the AI to output its Pre-Implementation Plan before editing files.
- **Maintenance Policy:**
  - Every PR that modifies API routes, DB schemas, UI primitives, env vars, or architectural patterns MUST update the corresponding file(s) in `ai-code-generation/` in the same PR.
