const express = require("express");

const controller = require("./activityPointsWrite.controller");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

const router = express.Router();

router.use(authenticate);
router.use(authorize("ADMIN", "SYSTEM_ADMIN"));

router.get("/logs", rateLimiters.adminHeavyRead, controller.getSyncLogs);

module.exports = router;
