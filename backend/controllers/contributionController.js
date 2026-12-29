const mongoose = require('mongoose');
const Contribution = require('../models/Contribution');
const { sendError } = require('../utils/sendError');

const CONTRIBUTION_TYPES = ['attraction', 'service'];
const ALL_STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
const CONTRIBUTOR_STATUSES = ['draft', 'submitted'];
const EDITABLE_STATUSES = ['draft', 'submitted'];

const ALLOWED_CATEGORIES = [
  'Nature',
  'Cultural',
  'Historical',
  'Coastal & Beach',
  'Community Experience',
  'Food & Crafts',
  'Wellness & Eco',
  'Local Service',
];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cleanString(value, maxLength = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function isSafeHttpUrl(raw) {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeStringArray(input, maxItems = 15, maxLen = 60) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of input) {
    const cleaned = cleanString(entry, maxLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function normalizeImages(input) {
  if (input === undefined || input === null) return { images: [] };
  if (!Array.isArray(input)) {
    return { error: 'Images must be an array.' };
  }
  if (input.length > 8) {
    return { error: 'You can attach up to 8 images per suggestion.' };
  }
  const images = [];
  for (const item of input) {
    if (!isPlainObject(item)) {
      return { error: 'Each image entry must be an object with url and optional caption.' };
    }
    const url = cleanString(item.url, 500);
    if (!url) continue;
    if (!isSafeHttpUrl(url)) {
      return { error: 'Image URLs must start with http:// or https://.' };
    }
    images.push({
      url,
      caption: cleanString(item.caption, 160),
    });
  }
  return { images };
}

function normalizeLocation(input) {
  if (input === undefined || input === null) return { location: null };
  if (!isPlainObject(input)) {
    return { error: 'Location must be an object with latitude and longitude.' };
  }
  const hasLat = input.latitude !== '' && input.latitude !== undefined && input.latitude !== null;
  const hasLng = input.longitude !== '' && input.longitude !== undefined && input.longitude !== null;
  if (!hasLat && !hasLng) return { location: null };
  if (hasLat !== hasLng) {
    return { error: 'Provide both latitude and longitude, or leave both blank.' };
  }
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { error: 'Latitude must be a number between -90 and 90.' };
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { error: 'Longitude must be a number between -180 and 180.' };
  }
  return { location: { latitude, longitude } };
}

function validateAndBuildPayload(rawPayload, type, isDraft) {
  if (!isPlainObject(rawPayload)) {
    return { error: 'Payload must be an object containing destination details.' };
  }

  const name = cleanString(rawPayload.name, 120);
  const description = cleanString(rawPayload.description, 2000);
  const district = cleanString(rawPayload.district, 60) || 'Galle';
  const town = cleanString(rawPayload.town, 80);
  const category = cleanString(rawPayload.category, 60);
  const directions = cleanString(rawPayload.directions, 600);
  const bestTimeToVisit = cleanString(rawPayload.bestTimeToVisit, 120);
  const entryFee = cleanString(rawPayload.entryFee, 100);
  const openingHours = cleanString(rawPayload.openingHours, 160);
  const contactName = cleanString(rawPayload.contactName, 100);
  const contactPhone = cleanString(rawPayload.contactPhone, 40);
  const contactEmail = cleanString(rawPayload.contactEmail, 120);

  if (!isDraft) {
    if (name.length < 3) {
      return { error: 'Destination name must be at least 3 characters.' };
    }
    if (description.length < 20) {
      return { error: 'Description must be at least 20 characters.' };
    }
    if (!town) {
      return { error: 'Town or village is required.' };
    }
    if (!category) {
      return { error: 'Category is required.' };
    }
    if (type === 'service' && !contactPhone && !contactEmail) {
      return { error: 'Provide at least a phone number or email for a local service.' };
    }
  }

  if (category && !ALLOWED_CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.` };
  }

  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return { error: 'Contact email is invalid.' };
  }

  const imageResult = normalizeImages(rawPayload.images);
  if (imageResult.error) return { error: imageResult.error };

  const locationResult = normalizeLocation(rawPayload.location);
  if (locationResult.error) return { error: locationResult.error };

  const payload = {
    name,
    description,
    district,
    town,
    category,
    activities: normalizeStringArray(rawPayload.activities),
    facilities: normalizeStringArray(rawPayload.facilities),
    bestTimeToVisit,
    entryFee,
    openingHours,
    directions,
    images: imageResult.images,
  };

  if (locationResult.location) {
    payload.location = locationResult.location;
  }

  if (type === 'service' || contactName || contactPhone || contactEmail) {
    payload.contactInfo = {
      name: contactName,
      phone: contactPhone,
      email: contactEmail,
    };
  }

  return { payload };
}

function serializeContribution(contribution) {
  return {
    id: contribution._id.toString(),
    user: contribution.user.toString(),
    type: contribution.type,
    status: contribution.status,
    payload: contribution.payload,
    moderatorNote: contribution.moderatorNote || '',
    createdAt: contribution.createdAt,
    updatedAt: contribution.updatedAt,
  };
}

// POST /api/contributions
async function createContribution(req, res, next) {
  try {
    if (!isPlainObject(req.body)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
      return;
    }

    const type = req.body.type === undefined ? 'attraction' : req.body.type;
    if (!CONTRIBUTION_TYPES.includes(type)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Type must be attraction or service.');
      return;
    }

    const status = req.body.status === undefined ? 'submitted' : req.body.status;
    if (!CONTRIBUTOR_STATUSES.includes(status)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Status must be draft or submitted.');
      return;
    }

    const { payload, error } = validateAndBuildPayload(req.body.payload, type, status === 'draft');
    if (error) {
      sendError(res, 400, 'VALIDATION_ERROR', error);
      return;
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

// GET /api/contributions/my?status=&type=
async function listMyContributions(req, res, next) {
  try {
    const filter = { user: req.user.id };

    if (req.query.status) {
      if (typeof req.query.status !== 'string' || !ALL_STATUSES.includes(req.query.status)) {
        sendError(res, 400, 'VALIDATION_ERROR', 'Invalid status filter.');
        return;
      }
      filter.status = req.query.status;
    }

    if (req.query.type) {
      if (typeof req.query.type !== 'string' || !CONTRIBUTION_TYPES.includes(req.query.type)) {
        sendError(res, 400, 'VALIDATION_ERROR', 'Invalid type filter.');
        return;
      }
      filter.type = req.query.type;
    }

    const contributions = await Contribution.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({
      success: true,
      data: {
        contributions: contributions.map(serializeContribution),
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
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is required.');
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
      sendError(res, 400, 'VALIDATION_ERROR', 'Type must be attraction or service.');
      return;
    }

    const nextStatus = req.body.status === undefined ? contribution.status : req.body.status;
    if (!CONTRIBUTOR_STATUSES.includes(nextStatus)) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Status must be draft or submitted.');
      return;
    }

    const rawPayload = req.body.payload === undefined ? contribution.payload : req.body.payload;
    const { payload, error } = validateAndBuildPayload(rawPayload, nextType, nextStatus === 'draft');
    if (error) {
      sendError(res, 400, 'VALIDATION_ERROR', error);
      return;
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
  createContribution,
  listMyContributions,
  getMyContributionById,
  updateMyContribution,
  deleteMyContribution,
};
