const { rateLimit } = require('express-rate-limit');
const { sendError } = require('../utils/sendError');

function sendLoginLimitError(req, res) { 
  sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many login attempts. Please try again later.');
}

function sendRegisterLimitError(req, res) {
  sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many registration attempts. Please try again later.');
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: sendLoginLimitError,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: sendRegisterLimitError,
});

module.exports = { loginLimiter, registerLimiter };