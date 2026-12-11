const express = require("express");
const router = express.Router();

const controller = require("./audit.controller");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

router.use(authenticate);
router.use(authorize("ADMIN", "SYSTEM_ADMIN"));

router.get("/", rateLimiters.adminHeavyRead, controller.listAuditLogs);

module.exports = router;
