const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post('/register', registerLimiter , registerUser);
router.post('/login', loginLimiter , loginUser);
router.get('/me', requireAuth, getMe);

module.exports = router;