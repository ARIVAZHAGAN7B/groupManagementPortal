const express = require("express");

const controller = require("./groupTierChange.controller");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

const router = express.Router();

router.use(authenticate);
router.use(authorize("ADMIN", "SYSTEM_ADMIN"));

router.get("/phases/:phase_id/preview", rateLimiters.adminHeavyRead, controller.getPhaseTierChangePreview);
router.get("/phases/:phase_id", rateLimiters.adminHeavyRead, controller.getPhaseWiseGroupTierChange);
router.post("/phases/:phase_id/groups/:group_id/apply", rateLimiters.tierApply, controller.applyPhaseTierChange);

module.exports = router;
