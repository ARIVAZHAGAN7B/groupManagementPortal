const express = require("express");
const router = express.Router();

const controller = require("./eligibility.controller");
const validation = require("./eligibility.validation");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

router.use(authenticate);

router.post(
  "/base-points",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.writeAction,
  validation.validateRecordBasePoints,
  controller.recordBasePoints
);

router.get(
  "/base-points/:student_id",
  authorize("ADMIN", "SYSTEM_ADMIN", "CAPTAIN"),
  validation.validateStudentIdParam,
  controller.getStudentBasePoints
);

router.get(
  "/admin/student-overview",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.adminHeavyRead,
  controller.getAdminStudentOverview
);

router.get(
  "/admin/student-profile/:student_id",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  validation.validateStudentIdParam,
  controller.getAdminStudentProfile
);

router.get(
  "/leaderboards",
  authorize("STUDENT", "CAPTAIN", "ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.adminHeavyRead,
  controller.getStudentLeaderboards
);

router.get(
  "/my-dashboard-summary",
  authorize("STUDENT", "CAPTAIN"),
  controller.getMyDashboardSummary
);

router.get(
  "/individual/me/history",
  authorize("STUDENT", "CAPTAIN"),
  controller.getMyIndividualEligibilityHistory
);

router.get(
  "/phases/:phase_id/groups/:group_id/summary",
  authorize("STUDENT", "CAPTAIN", "ADMIN", "SYSTEM_ADMIN"),
  controller.getGroupEligibilitySummary
);

router.post(
  "/phases/:phase_id/evaluate",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.heavyEvaluation,
  validation.validateEvaluatePhase,
  controller.evaluatePhaseEligibility
);

router.put(
  "/phases/:phase_id/individual/:student_id/override",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  validation.validateOverrideIndividualEligibility,
  controller.overrideIndividualEligibility
);

router.put(
  "/phases/:phase_id/group/:group_id/override",
  authorize("ADMIN", "SYSTEM_ADMIN"),
  validation.validateOverrideGroupEligibility,
  controller.overrideGroupEligibility
);

router.get(
  "/phases/:phase_id/individual",
  authorize("ADMIN", "SYSTEM_ADMIN", "CAPTAIN"),
  controller.getIndividualEligibility
);

router.get(
  "/phases/:phase_id/group",
  authorize("ADMIN", "SYSTEM_ADMIN", "CAPTAIN"),
  controller.getGroupEligibility
);

router.get(
  "/phases/:phase_id/individual/me",
  authorize("STUDENT", "CAPTAIN"),
  controller.getMyIndividualEligibility
);

module.exports = router;
