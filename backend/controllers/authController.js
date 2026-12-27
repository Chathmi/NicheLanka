const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/sendError');

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function registerUser(req, res, next) {
  try {
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
      return;
    }

    let name = req.body.name;
    let email = req.body.email;
    let password = req.body.password;

    if (typeof name !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Name is required.');
      return;
    }
    name = name.trim();
    if (name.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Name is required.');
      return;
    }

    if (typeof email !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email is required.');
      return;
    }
    email = email.trim();
    email = email.toLowerCase();
    if (email.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email is required.');
      return;
    }
    if (!isValidEmail(email)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email is invalid.');
      return;
    }

    if (typeof password !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Password is required.');
      return;
    }
    if (password.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Password is required.');
      return;
    }
    if (password.length < 8) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Password must be at least 8 characters.');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name,
      email: email,
      passwordHash: passwordHash,
    });

    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    res.status(201);
    res.json({
      success: true,
      data: {
        user: safeUser,
      },
    });
  }
  catch (error) {
    if (error.code === 11000) {
      sendError(res, 409, 'EMAIL_IN_USE', 'An account with this email already exists.');
      return;
    }
    next(error);
  }
}

async function loginUser(req, res, next) {
  try {
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
      return;
    }

    let email = req.body.email;
    let password = req.body.password;

    if (typeof email !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email is required');
      return;
    }
    email = email.trim();
    email = email.toLowerCase();
    if (email.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Email is required');
      return;
    }
    if (typeof password !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Password is required');
      return;
    }
    if (password.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Password is required');
      return;
    }

    const user = await User.findOne({ email: email });
    if (!user) {
      sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid Email or Password');
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordCorrect) {
      sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid Email or Password');
      return;
    }
    if (user.status === 'suspended') {
      sendError(res, 403, 'ACCOUNT_SUSPENDED', 'This account is suspended');
      return;
    }

    const token = jwt.sign(
      { sub: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200);
    res.json({
      success: true,
      data: {
        token: token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  }
  catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    res.status(200);
    res.json({
      success: true,
      data: {
        user: req.user,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

module.exports = { registerUser, loginUser, getMe };