const express = require("express");
const { registerStudent, registerAdmin, registerMultipleStudents } = require("../controllers/register.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/role.middleware");
const { rateLimiters } = require("../middlewares/rateLimit.middleware");

const router = express.Router();

// only ADMIN / SYSTEM_ADMIN can create users
router.post(
  "/student",
  authenticate,
  authorize("ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.registerUser,
  registerStudent
);

router.post(
  "/admin",
  authenticate,
  authorize("ADMIN", "SYSTEM_ADMIN"),
  rateLimiters.registerUser,
  registerAdmin
);

router.post(
  "/seed",
  authenticate,
  authorize("ADMIN"),
  rateLimiters.registerSeedBulk,
  registerMultipleStudents
);

module.exports = router;
