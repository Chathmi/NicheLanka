const mongoose = require('mongoose');
const Attraction = require('../models/Attraction');
const Contribution = require('../models/Contribution');
const { sendError } = require('../utils/sendError');
const {
  CONTRIBUTION_TYPES,
  ALL_STATUSES,
  CONTRIBUTOR_STATUSES,
  EDITABLE_STATUSES,
  isPlainObject,
  cleanString,
  escapeRegex,
  validateAndBuildPayload,
  sendValidationError,
  buildDuplicateNameTownFilter,
} = require('../utils/contributionValidation');

const PENDING_STATUSES = ['submitted', 'under_review'];
const LIST_STATUS_FILTERS = [...ALL_STATUSES, 'pending'];
const LIST_SORTS = {
  updated: { updatedAt: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { 'payload.name': 1, updatedAt: -1 },
};

function buildSummaryFromDocs(docs) {
  const counts = {
    total: docs.length,
    draft: 0,
    submitted: 0,
    under_review: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  };

  for (const doc of docs) {
    if (doc.status === 'draft') counts.draft += 1;
    else if (doc.status === 'submitted') {
      counts.submitted += 1;
      counts.pending += 1;
    } else if (doc.status === 'under_review') {
      counts.under_review += 1;
      counts.pending += 1;
    } else if (doc.status === 'approved') counts.approved += 1;
    else if (doc.status === 'rejected') counts.rejected += 1;
  }

  const reviewed = counts.approved + counts.rejected;
  counts.approvalRate = reviewed > 0 ? Math.round((counts.approved / reviewed) * 100) : null;
  return counts;
}

function serializeContribution(contribution) {
  return {
    id: contribution._id.toString(),
    user: contribution.user.toString(),
    type: contribution.type,
    status: contribution.status,
    payload: contribution.payload,
    moderatorNote: contribution.moderatorNote || '',
    revision: contribution.revision || null,
    createdAt: contribution.createdAt,
    updatedAt: contribution.updatedAt,
  };
}

async function checkForDuplicateSubmission({ userId, type, payload, excludeId = null }) {
  const name = payload?.name;
  const town = payload?.town;
  if (!name || !town) return null;

  const { nameRx, townRx } = buildDuplicateNameTownFilter(name, town);

  const existingQuery = {
    user: userId,
    type,
    status: { $in: ['submitted', 'under_review'] },
    'payload.name': nameRx,
    'payload.town': townRx,
  };
  if (excludeId) {
    existingQuery._id = { $ne: excludeId };
  }

  const existingSubmission = await Contribution.findOne(existingQuery).select('_id status').lean();
  if (existingSubmission) {
    return {
      code: 'DUPLICATE_SUBMISSION',
      message: `You already have a ${existingSubmission.status.replace('_', ' ')} submission for "${name}" in ${town}.`,
    };
  }

  if (type === 'attraction') {
    const published = await Attraction.findOne({
      status: 'approved',
      name: nameRx,
      town: townRx,
    })
      .select('_id')
      .lean();
    if (published) {
      return {
        code: 'ALREADY_PUBLISHED',
        message: `"${name}" in ${town} is already listed on NicheLanka.`,
      };
    }
  }

  return null;
}

// GET /api/contributions/services  (public) approved local services only
async function listApprovedServices(req, res, next) {
  try {
    const docs = await Contribution.find({ type: 'service', status: 'approved' }).sort({ updatedAt: -1 });
    // Pick fields one by one so the user id and moderator note never become public
    const services = docs.map(({ _id, payload = {} }) => ({
      id: _id.toString(),
      name: payload.name,
      description: payload.description,
      town: payload.town,
      category: payload.category,
      openingHours: payload.openingHours,
      price: payload.entryFee,
      directions: payload.directions,
      images: payload.images || [],
      contact: payload.contactInfo || {},
    }));
    res.status(200).json({ success: true, data: { services } });
  } catch (error) {
    next(error);
  }
}

// POST /api/contributions
async function createContribution(req, res, next) {
  try {
    if (!isPlainObject(req.body)) {
      sendValidationError(res, 'Request body is required.');
      return;
    }

    const type = req.body.type === undefined ? 'attraction' : req.body.type;
    if (!CONTRIBUTION_TYPES.includes(type)) {
      sendValidationError(res, 'Type must be attraction or service.', {
        type: 'Type must be attraction or service.',
      });
      return;
    }

    const status = req.body.status === undefined ? 'submitted' : req.body.status;
    if (!CONTRIBUTOR_STATUSES.includes(status)) {
      sendValidationError(res, 'Status must be draft or submitted.', {
        status: 'Status must be draft or submitted.',
      });
      return;
    }

    const { payload, error, fields } = validateAndBuildPayload(req.body.payload, type, status === 'draft');
    if (error) {
      sendValidationError(res, error, fields);
      return;
    }

    if (status === 'submitted') {
      const duplicate = await checkForDuplicateSubmission({
        userId: req.user.id,
        type,
        payload,
      });
      if (duplicate) {
        sendError(res, 409, duplicate.code, duplicate.message);
        return;
      }
    }

    const contribution = await Contribution.create({
      user: req.user.id,
      type,
      status,
      payload,
      moderatorNote: '',
    });

    res.status(201).json({
      success: true,
      data: {
        contribution: serializeContribution(contribution),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/contributions/my/summary
async function getMyContributionSummary(req, res, next) {
  try {
    const docs = await Contribution.find({ user: req.user.id }).sort({ updatedAt: -1 });
    const summary = buildSummaryFromDocs(docs);
    const recentUpdates = docs
      .filter((doc) => doc.status !== 'draft')
      .slice(0, 5)
      .map((doc) => ({
        id: doc._id.toString(),
        type: doc.type,
        status: doc.status,
        name: doc.payload?.name || 'Untitled submission',
        town: doc.payload?.town || '',
        moderatorNote: doc.moderatorNote || '',
        updatedAt: doc.updatedAt,
      }));

    res.status(200).json({
      success: true,
      data: {
        summary,
        recentUpdates,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/contributions/my?status=&type=&q=&sort=
async function listMyContributions(req, res, next) {
  try {
    const filter = { user: req.user.id };

    if (req.query.status) {
      if (typeof req.query.status !== 'string' || !LIST_STATUS_FILTERS.includes(req.query.status)) {
        sendValidationError(res, 'Invalid status filter.');
        return;
      }
      if (req.query.status === 'pending') {
        filter.status = { $in: PENDING_STATUSES };
      } else {
        filter.status = req.query.status;
      }
    }

    if (req.query.type) {
      if (typeof req.query.type !== 'string' || !CONTRIBUTION_TYPES.includes(req.query.type)) {
        sendValidationError(res, 'Invalid type filter.');
        return;
      }
      filter.type = req.query.type;
    }

    const search = cleanString(req.query.q, 80);
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { 'payload.name': rx },
        { 'payload.town': rx },
        { 'payload.category': rx },
        { moderatorNote: rx },
      ];
    }

    const sortKey = typeof req.query.sort === 'string' ? req.query.sort : 'updated';
    const sortSpec = LIST_SORTS[sortKey] || LIST_SORTS.updated;

    const [contributions, allUserDocs] = await Promise.all([
      Contribution.find(filter).sort(sortSpec),
      Contribution.find({ user: req.user.id }).sort({ updatedAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        contributions: contributions.map(serializeContribution),
        summary: buildSummaryFromDocs(allUserDocs),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/contributions/:id
async function getMyContributionById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
      return;
    }
    if (contribution.user.toString() !== req.user.id) {
      sendError(res, 403, 'FORBIDDEN', 'You can only view your own contributions.');
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        contribution: serializeContribution(contribution),
      },
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/contributions/:id
async function updateMyContribution(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }
    if (!isPlainObject(req.body)) {
      sendValidationError(res, 'Request body is required.');
      return;
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
      return;
    }
    if (contribution.user.toString() !== req.user.id) {
      sendError(res, 403, 'FORBIDDEN', 'You can only edit your own contributions.');
      return;
    }
    if (!EDITABLE_STATUSES.includes(contribution.status)) {
      sendError(
        res,
        409,
        'CONTRIBUTION_LOCKED',
        `Contributions with status "${contribution.status}" cannot be edited.`
      );
      return;
    }

    const nextType = req.body.type === undefined ? contribution.type : req.body.type;
    if (!CONTRIBUTION_TYPES.includes(nextType)) {
      sendValidationError(res, 'Type must be attraction or service.', {
        type: 'Type must be attraction or service.',
      });
      return;
    }

    const nextStatus = req.body.status === undefined ? contribution.status : req.body.status;
    if (!CONTRIBUTOR_STATUSES.includes(nextStatus)) {
      sendValidationError(res, 'Status must be draft or submitted.', {
        status: 'Status must be draft or submitted.',
      });
      return;
    }

    const rawPayload = req.body.payload === undefined ? contribution.payload : req.body.payload;
    const { payload, error, fields } = validateAndBuildPayload(rawPayload, nextType, nextStatus === 'draft');
    if (error) {
      sendValidationError(res, error, fields);
      return;
    }

    if (nextStatus === 'submitted') {
      const duplicate = await checkForDuplicateSubmission({
        userId: req.user.id,
        type: nextType,
        payload,
        excludeId: contribution._id,
      });
      if (duplicate) {
        sendError(res, 409, duplicate.code, duplicate.message);
        return;
      }
    }

    contribution.type = nextType;
    contribution.status = nextStatus;
    contribution.payload = payload;
    await contribution.save();

    res.status(200).json({
      success: true,
      data: {
        contribution: serializeContribution(contribution),
      },
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/contributions/:id/revision  (propose a change to your approved content)
async function submitRevision(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
    }
    const contribution = await Contribution.findById(id);
    if (!contribution) {
      return sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
    }
    if (contribution.user.toString() !== req.user.id) {
      return sendError(res, 403, 'FORBIDDEN', 'You can only change your own contributions.');
    }
    if (contribution.status !== 'approved') {
      return sendError(res, 409, 'CONTRIBUTION_LOCKED', 'Only approved contributions can have changes proposed.');
    }
    const { payload, error, fields } = validateAndBuildPayload(req.body?.payload, contribution.type, false);
    if (error) return sendValidationError(res, error, fields);

    // sending again replaces the change that is still waiting
    contribution.revision = { payload, status: 'pending', note: '', submittedAt: new Date() };
    await contribution.save();
    res.status(200).json({ success: true, data: { contribution: serializeContribution(contribution) } });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/contributions/:id/submit
async function submitContributionDraft(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
      return;
    }
    if (contribution.user.toString() !== req.user.id) {
      sendError(res, 403, 'FORBIDDEN', 'You can only submit your own contributions.');
      return;
    }
    if (contribution.status !== 'draft') {
      sendError(
        res,
        409,
        'CONTRIBUTION_LOCKED',
        `Only draft contributions can be submitted (current status: "${contribution.status}").`
      );
      return;
    }

    const { payload, error, fields } = validateAndBuildPayload(contribution.payload, contribution.type, false);
    if (error) {
      sendValidationError(res, error, fields);
      return;
    }

    const duplicate = await checkForDuplicateSubmission({
      userId: req.user.id,
      type: contribution.type,
      payload,
      excludeId: contribution._id,
    });
    if (duplicate) {
      sendError(res, 409, duplicate.code, duplicate.message);
      return;
    }

    contribution.payload = payload;
    contribution.status = 'submitted';
    await contribution.save();

    res.status(200).json({
      success: true,
      data: {
        contribution: serializeContribution(contribution),
      },
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/contributions/:id
async function deleteMyContribution(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      sendError(res, 400, 'INVALID_ID', 'Invalid contribution id.');
      return;
    }

    const contribution = await Contribution.findById(id);
    if (!contribution) {
      sendError(res, 404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found.');
      return;
    }
    if (contribution.user.toString() !== req.user.id) {
      sendError(res, 403, 'FORBIDDEN', 'You can only delete your own contributions.');
      return;
    }
    if (contribution.status !== 'draft') {
      sendError(res, 409, 'CONTRIBUTION_LOCKED', 'Only draft contributions can be deleted.');
      return;
    }

    await contribution.deleteOne();
    res.status(200).json({
      success: true,
      data: { deletedId: id },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listApprovedServices,
  submitRevision,
  createContribution,
  getMyContributionSummary,
  listMyContributions,
  getMyContributionById,
  updateMyContribution,
  submitContributionDraft,
  deleteMyContribution,
};
