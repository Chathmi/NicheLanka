const mongoose = require('mongoose');
const User = require('../models/User');
const { writeAuditLog } = require('../utils/auditLog');
const { sendError } = require('../utils/sendError');

async function listUsers(req, res, next) {
  try {
    let filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.q) {
      const search = req.query.q.trim();
      if (search.length > 0) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }
    }
    const users = await User.find(filter).select('-passwordHash');
    const safeUsers = users.map(function (user) {
      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };
    });
    res.status(200);
    res.json({
      success: true,
      data: {
        users: safeUsers,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid User Id');
      return;
    }
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request Body is required.');
      return;
    }
    const role = req.body.role;
    if (role !== 'tourist' && role !== 'contributor' && role !== 'admin') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Role must be tourist, contributor or admin.');
      return;
    }

    if (req.user.id === id) {
      sendError(res, 400, 'INVALID_OPERATION', 'You cannot change your own role.');
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      sendError(res, 404, 'USER_NOT_FOUND', 'User not found.');
      return;
    }

    user.role = role;
    await user.save();
    await writeAuditLog(req, 'user.role_changed', 'User', user._id, {
      role: role,
    });

    const safeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    res.status(200);
    res.json({
      success: true,
      data: {
        user: safeUser,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

module.exports = { listUsers, updateUserRole };