# End-to-End (E2E) Testing Standards

> **Status:** No E2E framework is installed today (`[Verified]`). This document defines the **Proposed** critical E2E smoke suite `[NEEDS DEVELOPER DECISION]`.

---

## 1. Current State [Verified]

- Zero E2E tests (`Playwright`, `Cypress`, or `Puppeteer`) exist in `client/`, `server/`, or `.github/workflows/ci.yml`.
- End-to-end verification currently relies on Docker Compose (`docker compose up --build -d`) or local dev servers plus manual browser testing.

---

## 2. Proposed Critical E2E User Journeys `[Proposed]`

When an E2E runner (e.g., Playwright) is approved and added, cover these 6 high-risk cross-stack journeys first:

1. **Auth & Role Routing:** Login as Student -> lands on `/my-group` / dashboard; login as Admin -> lands on Admin `/` dashboard; expired cookie redirects to `/login`.
2. **Group Join & Leadership Flow:** Student applies to group -> Captain/Admin approves -> `My Group` updates via Socket.IO -> Student applies for missing leadership role -> Admin approves -> Group status flips `INACTIVE -> ACTIVE`.
3. **Phase Creation, Base Points & Eligibility:** Admin creates active phase -> awards base points -> phase finalizes -> Student sees eligibility status & leaderboard points.
4. **Event Registration & On-Duty Proof Flow:** Student creates event team -> invites teammate -> teammate accepts on `/requests` -> Captain uploads OD proof (`<= 5 MB`) for offline round -> Admin approves Faculty + HOD + Admin -> `rounds_cleared` increments.
5. **AI Support & Triage Escalation:** Student submits support query -> high-confidence escalation creates ticket -> Admin sees and resolves ticket at `/support-triage`.
6. **Theme & Mobile Responsiveness:** Toggle `light`/`dark` mode and verify mobile drawer (`< 1024px`) navigation across key pages.
