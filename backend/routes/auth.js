const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth } = require('../middleware/auth');
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { getProfile, updateProfile, changePassword } = require('../controllers/profileController');
const { sendError } = require('../utils/sendError');

const router = express.Router();

// Slow down password guessing and bulk sign-ups (disabled when NODE_ENV=test)
function limiter(limit, windowMs, extra) {
  return rateLimit({
    windowMs,
    limit,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (req, res) => sendError(res, 429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please try again later.'),
    ...extra,
  });
}
const loginLimiter = limiter(10, 15 * 60 * 1000, { skipSuccessfulRequests: true });
const registerLimiter = limiter(10, 60 * 60 * 1000);
const passwordLimiter = limiter(10, 15 * 60 * 1000, { skipSuccessfulRequests: true });

router.post('/register', registerLimiter, registerUser);
router.post('/login', loginLimiter, loginUser);
router.get('/me', requireAuth, getMe);

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, passwordLimiter, changePassword);

module.exports = router;
