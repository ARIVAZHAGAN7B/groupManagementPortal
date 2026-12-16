# Validation Standards

> **Source of Truth:** `joi` (`^18.0.2`), `server/modules/*/*.validation.js`, and service-layer normalizers.

---

## 1. Current Validation Landscape [Verified]

| Validation Pattern | Modules Using It | Behavior |
| --- | --- | --- |
| **Joi Middleware (`*.validation.js`)** | `eligibility`, `eventJoinRequest`, `groupPoint`, `groupTierRequest`, `joinRequest`, `leadershipRequest`, `teamTarget` | Validates `req.body` and/or `req.params`, returning `400 { message: error.details[0].message }` before controller runs. |
| **Custom Middleware (`*.validation.js`)** | `membership` | Manual `if` checks in `membership.validation.js`; `group.validation.js` exists but is empty (`0 bytes`). |
| **Service-Layer Validation Only** | `auth`, `register`, `group`, `phase`, `teamChangeTier`, `groupTierChange`, `event`, `team`, `hub`, `section`, `onDuty`, `systemConfig`, `support`, `audit`, `activityPointsWrite` | Validates inside `*.service.js` / `*.controller.js`, throwing `Error` caught by controller. |

---

## 2. Standard Joi Validation Pattern for New & Updated Routes [Verified + Proposed]

Follow the pattern established in [eligibility.validation.js](file:///home/arivu/groupManagementPortal/server/modules/eligibility/eligibility.validation.js) and [groupTierRequest.validation.js](file:///home/arivu/groupManagementPortal/server/modules/groupTierRequest/groupTierRequest.validation.js):

```js
const Joi = require("joi");

exports.validateExample = (req, res, next) => {
  const schema = Joi.object({
    group_id: Joi.number().integer().positive().required(),
    reason: Joi.string().trim().min(3).max(255).required()
  });

  const { error, value } = schema.validate(req.body, { abortEarly: true });
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }
  req.body = value; // preserves trimmed/coerced values
  next();
};
```

### Mandatory Validation Rules [Proposed + Verified]
1. **Validate all route params (`:id`, `:groupId`, `:teamId`, `:phase_id`)** — do not pass raw `Number(req.params.id)` (`NaN`) to SQL queries (observed gap in `section.service.js`, `eventJoinRequest.routes.js`).
2. **Enforce numeric bounds on points and pagination:**
   - Reject negative/zero `points` unless explicitly designed as a deduction (`eligibility.validation.js` currently allows any integer, including negatives).
   - Cap query `limit` with `Math.min(maxLimit, ...)` (`searchEventRegistrationCandidates` currently leaves `limit` uncapped).
3. **Restrict URLs to `http:` / `https:` schemes:** `event.service.js` `normalizeUrl` currently accepts any `scheme://` accepted by `new URL()` (including `javascript://`); new URL validators must assert `["http:", "https:"].includes(parsed.protocol)`.
4. **Enforce max character length on text inputs** before sending to Gemini AI (`support.controller.js` lacks max-length check on `message`) or inserting into `TEXT`/`VARCHAR` columns.
5. **Reassign validated `value` back to `req.body`/`req.params`** so trimmed strings and parsed types propagate cleanly to controllers.
