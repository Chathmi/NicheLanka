const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { registerUser, loginUser, getMe } = require('../controllers/authController');

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', requireAuth, getMe);

module.exports = router;