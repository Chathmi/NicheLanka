const mongoose = require('mongoose');
const User = require('../models/User');
const { writeAuditLog } = require('../utils/auditLog');
const { sendError } = require('../utils/sendError');

// PATCH /api/admin/users/:id/status   { status: 'active' | 'suspended' }
async function updateUserStatus(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid User Id');
      return;
    }
    const status = req.body && req.body.status;
    if (status !== 'active' && status !== 'suspended') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Status must be active or suspended.');
      return;
    }
    if (req.user.id === id) {
      sendError(res, 400, 'INVALID_OPERATION', 'You cannot change your own account status.');
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      return;
    }
    user.status = status;
    await user.save();
    await writeAuditLog(req, 'user.status_changed', 'User', user._id, { status });

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { updateUserStatus };
