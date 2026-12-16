# API Versioning & Backward Compatibility

> **Status:** Current versioning state is **Verified**; future versioning strategy is `[Proposed]` `[NEEDS DEVELOPER DECISION]`.

---

## 1. Current Versioning State [Verified]

- **Unversioned URI Prefix:** All endpoints are mounted directly under `/api/<resource>` in [server/app.js](file:///home/arivu/groupManagementPortal/server/app.js) (there is no `/api/v1/` prefix).
- **Backward-Compatible Route Aliases Currently Maintained:**
  - `/api/event-groups` -> aliases `teamRoutes` (`/api/teams`) ([app.js#L65](file:///home/arivu/groupManagementPortal/server/app.js#L65)).
  - `/api/event-group-join-requests` -> aliases `eventJoinRequestRoutes` (`/api/event-join-requests`) ([app.js#L67](file:///home/arivu/groupManagementPortal/server/app.js#L67)).
  - `/api/group-tier-change` -> wrapper/alias routes delegating to `teamChangeTier.service.js` (`/api/team-change-tier`) ([app.js#L74-L75](file:///home/arivu/groupManagementPortal/server/app.js#L74-L75)).
- **Backward-Compatible Response Aliases:**
  - `leadershipRequest.service.js:386-388` returns both `groups_with_missing_leadership*` and legacy aliases `groups_without_leadership*`.

---

## 2. Compatibility Rules for Code Generation [Verified + Proposed]

1. **Do not remove or rename existing `/api/*` routes or aliases** unless all frontend callers (`client/src/service/*.js`) and tests (`server/__tests__/`) are updated together and removal is approved.
2. **Additive-Only Changes on Existing Endpoints:** When extending existing response payloads, add new fields without removing or renaming existing keys.
3. **New Endpoints:** Continue mounting under `/api/<domain>` matching existing conventions until the team decides on `/api/v1` (`[NEEDS DEVELOPER DECISION]`).
4. **Breaking Changes Protocol:** If a breaking contract change is unavoidable:
   - `[Proposed]` Introduce a new path (or optional query/header version flag) while keeping the old path operational during transition, or update all `client/src/service/*.api.js` callers in the same PR.
