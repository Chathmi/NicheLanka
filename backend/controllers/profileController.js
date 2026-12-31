const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendError } = require('../utils/sendError');

const NAME_MIN = 2;
const NAME_MAX = 80;
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt only uses the first 72 bytes

function toProfile(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

// GET /api/auth/profile
async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      return;
    }
    res.status(200).json({ success: true, data: { user: toProfile(user) } });
  } catch (error) {
    next(error);
  }
}

// PUT /api/auth/profile   { name }
// Only the name can be changed here. Email, role and status are never read from the body,
// so a user cannot promote themselves by sending extra fields.
async function updateProfile(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body.name !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Name is required.');
      return;
    }
    const name = body.name.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
    if (name.length < NAME_MIN || name.length > NAME_MAX) {
      sendError(res, 400, 'VALIDATION_ERROR', `Name must be ${NAME_MIN}-${NAME_MAX} characters.`);
      return;
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      return;
    }
    user.name = name;
    await user.save();
    res.status(200).json({ success: true, data: { user: toProfile(user) } });
  } catch (error) {
    next(error);
  }
}

// PUT /api/auth/password   { currentPassword, newPassword }
async function changePassword(req, res, next) {
  try {
    const body = req.body || {};
    const { currentPassword, newPassword } = body;
    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Current password is required.');
      return;
    }
    if (typeof newPassword !== 'string' || newPassword.length < PASSWORD_MIN) {
      sendError(res, 400, 'VALIDATION_ERROR', `New password must be at least ${PASSWORD_MIN} characters.`);
      return;
    }
    if (Buffer.byteLength(newPassword, 'utf8') > PASSWORD_MAX_BYTES) {
      sendError(res, 400, 'VALIDATION_ERROR', `New password must be at most ${PASSWORD_MAX_BYTES} bytes.`);
      return;
    }
    if (newPassword === currentPassword) {
      sendError(res, 400, 'VALIDATION_ERROR', 'New password must be different from the current password.');
      return;
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      return;
    }
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) {
      // 400 (not 401) so the frontend does not mistake it for an expired session
      sendError(res, 400, 'WRONG_PASSWORD', 'Current password is incorrect.');
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.status(200).json({ success: true, data: { message: 'Password updated.' } });
  } catch (error) {
    next(error);
  }
}

module.exports = { getProfile, updateProfile, changePassword };
