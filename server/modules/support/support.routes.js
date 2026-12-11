const express = require("express");
const router = express.Router();
const supportController = require("./support.controller");
const { authenticate } = require("../../middlewares/auth.middleware");
const { authorize } = require("../../middlewares/role.middleware");
const { rateLimiters } = require("../../middlewares/rateLimit.middleware");

router.post("/chat", authenticate, rateLimiters.supportChat, supportController.chat);
router.get("/suggestions", authenticate, rateLimiters.supportSuggestions, supportController.getSuggestions);
router.get("/my-tickets", authenticate, supportController.getMyTickets);

router.get("/tickets", authenticate, authorize("ADMIN", "SYSTEM_ADMIN"), supportController.listTickets);
router.patch(
  "/tickets/:ticketId",
  authenticate,
  authorize("ADMIN", "SYSTEM_ADMIN"),
  supportController.updateTicketStatus
);

module.exports = router;
