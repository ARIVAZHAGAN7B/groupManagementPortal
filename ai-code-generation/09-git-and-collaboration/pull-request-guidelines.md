# Pull Request Guidelines

> **Status:** CI checks in `.github/workflows/ci.yml` are **Verified**; PR template structure below is `[Proposed]`.

---

## 1. PR Size & Scope Rules `[Proposed]`

- Keep PRs small and single-purpose (ideally `< 400` lines changed outside generated lockfiles/migrations).
- Separate documentation-only PRs or large refactors from feature PRs.
- For AI-generated PRs, attach the AI's **Before Implementation** plan and **After Implementation** report.

---

## 2. Standard PR Description Template `[Proposed]`

```markdown
## Summary
- What changed and why (link issue/requirement).

## Scope & Impact
- Backend modules / routes touched:
- Frontend pages / components touched:
- Database migrations added: (Yes/No — migration filename)
- Breaking changes: (Yes/No)

## Verification
- [ ] `cd server && npm test` passed (paste summary)
- [ ] `cd client && npm run lint` passed
- [ ] `cd client && npm run build` passed
- [ ] Tested Light & Dark themes and mobile/desktop viewports (for UI changes)
- [ ] Updated `ai-code-generation/` docs if API, DB, or UI primitives changed
```

---

## 3. Merge Requirements [Verified + Proposed]

1. `.github/workflows/ci.yml` (`server-tests` and `client-checks`) MUST pass cleanly on `pull_request` to `main` (`[Verified]`).
2. At least one human peer review approval (`[Proposed]`) — never self-merge unreviewed AI-generated security, auth, or migration code.
3. Resolve all review comments and re-run checks after final commits.
