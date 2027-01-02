const { rateLimit } = require('express-rate-limit');
const { sendError } = require('../utils/sendError');

function skipInTests() {
  if (process.env.NODE_ENV === 'test') {
    return true;
  }
  return false;
}

function sendLoginLimitError(req, res) {
  sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many login attempts. Please try again later.');
}

function sendRegisterLimitError(req, res) {
  sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many registration attempts. Please try again later.');
}

function sendPasswordLimitError(req, res) {
  sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many password attempts. Please try again later.');
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: skipInTests,
  handler: sendLoginLimitError,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: skipInTests,
  handler: sendRegisterLimitError,
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: skipInTests,
  handler: sendPasswordLimitError,
});

module.exports = { loginLimiter, registerLimiter, passwordLimiter };
