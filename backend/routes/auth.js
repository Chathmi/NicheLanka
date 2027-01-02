const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { getProfile, updateProfile, changePassword } = require('../controllers/profileController');
const { loginLimiter, registerLimiter, passwordLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post('/register', registerLimiter, registerUser);
router.post('/login', loginLimiter, loginUser);
router.get('/me', requireAuth, getMe);

router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, passwordLimiter, changePassword);

module.exports = router;
