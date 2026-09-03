'use strict';

const router = require('express').Router();
const AssistantController = require('../controllers/assistant.controller');
const { authMiddleware } = require('../../../core/middleware/auth.middleware');
const { createRateLimiter } = require('../../../core/middleware/rateLimit.middleware');

router.use(authMiddleware());

router.post(
  '/chat',
  createRateLimiter({
    windowMs: 60_000,
    max: Number(process.env.ASSISTANT_RATE_LIMIT || 30),
    messageKey: 'rate_limit.general',
  }),
  AssistantController.chat,
);

module.exports = router;
