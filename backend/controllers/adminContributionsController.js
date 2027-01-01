const mongoose = require('mongoose');
const User = require('../models/User');
const Contribution = require('../models/Contribution');
const { writeAuditLog } = require('../utils/auditLog');
const { syncContributionAttraction, applyRevisionToAttraction } = require('../utils/publishContribution');
const { sendError } = require('../utils/sendError');

const CONTRIBUTION_STATUSES = [
  'draft', 'submitted', 'under_review', 'approved', 'rejected',
];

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
    const users = await User.find({ _id: { $in: contributions.map((c) => c.user) } });
    const names = new Map(users.map((u) => [u._id.toString(), `${u.name} (${u.email})`]));
    const safeContributions = contributions.map(function (contribution) {
      return {
        id: contribution._id.toString(),
        user: contribution.user.toString(),
        submitter: names.get(contribution.user.toString()) || null,
        type: contribution.type,
        status: contribution.status,
        payload: contribution.payload,
        moderatorNote: contribution.moderatorNote,
        revision: contribution.revision || null,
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

async function updateContribution(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }
    if (!req.body) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
      return;
    }
    const status = req.body.status;
    if (!CONTRIBUTION_STATUSES.includes(status)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Status must be draft, submitted, under_review, approved, or rejected.');
      return;
    }

    let moderatorNote = req.body.moderatorNote;
    if (moderatorNote !== undefined && typeof moderatorNote !== 'string') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Moderator note must be string.');
      return;
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
      return;
    }

    const previousStatus = contribution.status;
    contribution.status = status;
    if (moderatorNote !== undefined) {
      contribution.moderatorNote = moderatorNote;
    }
    // publish first, so a contribution is never marked approved if publishing fails
    try {
      await syncContributionAttraction(contribution, status);
    }
    catch (error) {
      if (error.name === 'ValidationError') {
        sendError(res, 400, 'VALIDATION_ERROR', 'This submission is missing details needed to publish it.');
        return;
      }
      throw error;
    }
    await contribution.save();

    let action = 'contribution.status_changed';
    if (status === 'approved') {
      action = 'contribution.approved';
    }
    if (status === 'rejected') {
      action = 'contribution.rejected';
    }
    await writeAuditLog(req, action, 'Contribution', contribution._id, {
      status: status,
      previousStatus: previousStatus,
    });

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
    res.json({
      success: true,
      data: {
        contribution: safeContribution,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

// PATCH /api/admin/contributions/:id/revision  { decision: 'approve' | 'reject', note }
async function reviewRevision(req, res, next) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
    }
    const { decision, note = '' } = req.body || {};
    if (!['approve', 'reject'].includes(decision) || typeof note !== 'string') {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Decision must be approve or reject, and note must be text.');
    }
    const contribution = await Contribution.findById(id);
    if (!contribution) {
      return sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    }
    if (contribution.status !== 'approved' || contribution.revision?.status !== 'pending') {
      return sendError(res, 409, 'NO_PENDING_REVISION', 'There is no change waiting for review.');
    }

    if (decision === 'approve') {
      const nextPayload = contribution.revision.payload;
      try {
        await applyRevisionToAttraction(contribution, nextPayload);
      } catch (error) {
        if (error.name !== 'ValidationError') throw error;
        return sendError(res, 400, 'VALIDATION_ERROR', 'This change is missing details needed to publish it.');
      }
      contribution.payload = nextPayload;
      contribution.revision = null;
    } else {
      contribution.revision = { ...contribution.revision, status: 'rejected', note };
    }
    await contribution.save();
    await writeAuditLog(req, `contribution.revision_${decision === 'approve' ? 'approved' : 'rejected'}`, 'Contribution', contribution._id, {});
    res.status(200).json({ success: true, data: { id: contribution._id.toString() } });
  } catch (error) {
    next(error);
  }
}

module.exports = { listContributions, updateContribution, reviewRevision };