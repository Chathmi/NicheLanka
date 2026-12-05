const express = require('express');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');
const router = express.Router();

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
          { name: { $regex: search, $options: 'i'} },
          { email: {$regex: search, $options: 'i'} },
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

router.get('/users', requireAuth, requireRole('admin'), listUsers);

module.exports = router;