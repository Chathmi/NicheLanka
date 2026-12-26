const mongoose = require('mongoose');
const express = require('express');
const User = require('../models/User');
const Contribution = require('../models/Contribution');
const { requireAuth, requireRole } = require('../middleware/auth');
const { writeAuditLog } = require('../utils/auditLog');
const router = express.Router();

function sendError(res, status, code, message) { 
  res.status(status);
  res.json({
    success: false,
    error: {
      code: code,
      message: message,
    },
  });
}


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

async function listContributions(req, res, next) {
  try { 
    let filter = {};
    if (req.query.status) { 
      filter.status = req.query.status;
    }
    if (req.query.type) {
      filter.type = req.query.type;
    }

    const contributions = await Contribution.find(filter).sort({ createdAt: -1 });
    const safeContributions = contributions.map(function (contribution) { 
      return {
        id: contribution._id.toString(),
        user: contribution.user.toString(),
        type: contribution.type,
        status: contribution.status,
        payload: contribution.payload,
        moderatorNote: contribution.moderatorNote,
        createdAt: contribution.createdAt,
        updatedAt: contribution.updatedAt,
      };
    });
    
    res.status(200);
      res.json({
        success: true,
        data: {
          contributions: safeContributions,
        },
      }); 
    }

  catch (error) {
    next(error);
  }
}

const CONTRIBUTION_STATUSES = [
  'draft', 'submitted', 'under_review', 'approved', 'rejected',
];

async function updateContribution(req, res, next) {
  try { 
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required. ');
      return;
    }
    const status = req.body.status;
     if (!CONTRIBUTION_STATUSES.includes(status)) {
       sendError(res, 400, 'VALIDATION_ERROR', 'Status must be draft, submitted, under_review, approved, or rejected.');
       return;
     }
    
    let moderatorNote = req.body.moderatorNote;
    if (moderatorNote !== undefined && typeof moderatorNote !== 'string') { 
      sendError(res, 400, 'VALIDATION_ERROR', 'Moderator note must be string. ');
      return;
    }
    
    const contribution = await Contribution.findById(id);
    if (!contribution) { 
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found. ');
      return;
    }
    
    const previousStatus = contribution.status;
    contribution.status = status;
    if (moderatorNote !== undefined) { 
      contribution.moderatorNote = moderatorNote;
    }
    await contribution.save();

    let action = 'contribution.status_changed';
    if (status === 'approved') { 
      action = 'contribution.approved';
    }
    if (status === 'rejected') { 
      action = 'contribution.rejected';
    }
    await writeAuditLog(
      req, action, 'Contribution', contribution._id, {
        status: status,
        previousStatus: previousStatus,
      }
    );
    
    const safeContribution = {
         id: contribution._id.toString(),
         user: contribution.user.toString(),
         type: contribution.type,
         status: contribution.status,
         payload: contribution.payload,
         moderatorNote: contribution.moderatorNote,
         createdAt: contribution.createdAt,
         updatedAt: contribution.updatedAt,
    };

    res.status(200);
    res.json(
      {
        success: true,
        data: {
          contribution: safeContribution,
        },
      }
    );
  }
  catch (error) {
    next(error);
  }
}

router.get('/users', requireAuth, requireRole('admin'), listUsers);

router.patch('/users/:id/role', requireAuth, requireRole('admin'), updateUserRole);

async function updateUserRole (req, res, next) { 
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
    await writeAuditLog(
      req, 'user.role_changed', 'User', user._id,
      {role: role,}
    );
   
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
  catch (error){ 
    next(error);
  }
}

router.get('/contributions', requireAuth, requireRole('admin'), listContributions);
router.patch('/contributions/:id', requireAuth, requireRole('admin'), updateContribution);

module.exports = router;

