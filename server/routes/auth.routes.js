const express = require("express");
const { listDemoAccounts, login, logout } = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { rateLimiters } = require("../middlewares/rateLimit.middleware");
const { getSessionExpiresAt } = require("../utils/jwt");

const router = express.Router();

router.post("/login", rateLimiters.authLoginIp, rateLimiters.authLoginAccount, login);
router.get("/demo-accounts", rateLimiters.authDemoAccounts, listDemoAccounts);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, (req, res) => {
  // req.user is set by authenticate middleware
  console.log("Authenticated user:", req.user);
  res.json({
    userId: req.user.userId,
    role: req.user.role,
    name: req.user.name,
    sessionExpiresAt: getSessionExpiresAt(req.user)
  });
});


module.exports = router;
