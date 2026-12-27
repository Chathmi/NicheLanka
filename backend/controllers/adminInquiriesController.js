const mongoose = require('mongoose');
const Inquiry = require('../models/Inquiry');
const { writeAuditLog } = require('../utils/auditLog');
const { sendError } = require('../utils/sendError');

const INQUIRY_STATUSES = ['new', 'read', 'replied', 'closed'];

function toSafeInquiry(inquiry) {
  let attractionId = null;
  if (inquiry.attraction) {
    attractionId = inquiry.attraction.toString();
  }
  let repliedById = null;
  if (inquiry.repliedBy) {
    repliedById = inquiry.repliedBy.toString();
  }
  return {
    id: inquiry._id.toString(),
    name: inquiry.name,
    email: inquiry.email,
    phone: inquiry.phone,
    attraction: attractionId,
    subject: inquiry.subject,
    message: inquiry.message,
    status: inquiry.status,
    adminReply: inquiry.adminReply,
    repliedBy: repliedById,
    repliedAt: inquiry.repliedAt,
    createdAt: inquiry.createdAt,
    updatedAt: inquiry.updatedAt,
  };
}

async function listInquiries(req, res, next) {
  try {
    let filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const inquiries = await Inquiry.find(filter).sort({ createdAt: -1 });
    const safeInquiries = inquiries.map(toSafeInquiry);

    res.status(200);
    res.json({
      success: true,
      data: {
        inquiries: safeInquiries,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

async function updateInquiry(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid inquiry id.');
      return;
    }
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
      return;
    }

    const status = req.body.status;
    const adminReply = req.body.adminReply;
    if (status === undefined && adminReply === undefined) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Provide a status or an adminReply.');
      return;
    }
    if (status !== undefined && !INQUIRY_STATUSES.includes(status)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Status must be new, read, replied, or closed.');
      return;
    }
    if (adminReply !== undefined && typeof adminReply !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Admin reply must be a string.');
      return;
    }

    const inquiry = await Inquiry.findById(id);
    if (!inquiry) {
      sendError(res, 404, 'INQUIRY_NOT_FOUND', 'Inquiry not found.');
      return;
    }

    const previousStatus = inquiry.status;
    if (status !== undefined) {
      inquiry.status = status;
    }
    if (adminReply !== undefined) {
      inquiry.adminReply = adminReply;
      inquiry.repliedBy = req.user.id;
      inquiry.repliedAt = new Date();
      if (status === undefined) {
        inquiry.status = 'replied';
      }
    }
    await inquiry.save();

    let action = 'inquiry.status_changed';
    if (inquiry.status === 'closed') {
      action = 'inquiry.closed';
    }
    else if (adminReply !== undefined) {
      action = 'inquiry.replied';
    }
    await writeAuditLog(req, action, 'Inquiry', inquiry._id, {
      status: inquiry.status,
      previousStatus: previousStatus,
    });

    res.status(200);
    res.json({
      success: true,
      data: {
        inquiry: toSafeInquiry(inquiry),
      },
    });
  }
  catch (error) {
    next(error);
  }
}

module.exports = { listInquiries, updateInquiry };