const express = require('express');
const router = express.Router();
const supportController = require('./support.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { rateLimiters } = require('../../middlewares/rateLimit.middleware');

router.post('/chat', authenticate, rateLimiters.supportChat, supportController.chat);
router.get('/suggestions', authenticate, rateLimiters.supportSuggestions, supportController.getSuggestions);

module.exports = router;
