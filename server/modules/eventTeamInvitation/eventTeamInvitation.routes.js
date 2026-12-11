const express = require("express");
const router = express.Router();

const controller = require("./eventTeamInvitation.controller");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

router.use(authenticate);

router.get(
  "/my",
  authorize("STUDENT", "CAPTAIN"),
  controller.getMyInvitations
);

router.put(
  "/:invitationId/respond",
  authorize("STUDENT", "CAPTAIN"),
  rateLimiters.writeAction,
  controller.respondToInvitation
);

module.exports = router;
