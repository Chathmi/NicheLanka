const mongoose = require('mongoose');
const Review = require('../models/Review');
const Attraction = require('../models/Attraction');
const { ok, fail, serverError, isObjectId } = require('../utils/http');

const MAX_TEXT = 1000;
const REVIEW_FIELDS = 'user userName attraction rating text edited createdAt updatedAt';
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  highest: { rating: -1, createdAt: -1, _id: -1 },
  lowest: { rating: 1, createdAt: -1, _id: -1 },
};

// ---- validation helpers (whitelisted fields only; nothing else from the body is ever stored) ----
function parseRating(v) {
  if (typeof v === 'string' && v.trim() !== '') v = Number(v);
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5 ? v : null;
}
function parseText(v) {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  return t.length <= MAX_TEXT ? t : null;
}

// Rating summary + distribution for one attraction (single aggregate)
async function getSummary(attractionId) {
  const rows = await Review.aggregate([
    { $match: { attraction: new mongoose.Types.ObjectId(attractionId) } },
    { $group: { _id: '$rating', n: { $sum: 1 } } },
  ]);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let total = 0;
  rows.forEach(({ _id, n }) => {
    distribution[_id] = n;
    count += n;
    total += _id * n;
  });
  return { average: count ? Math.round((total / count) * 10) / 10 : 0, count, distribution };
}

// Keep the numbers used by discovery cards / sorting in sync with the reviews
async function syncAttractionRating(attractionId) {
  const { average, count } = await getSummary(attractionId);
  await Attraction.updateOne({ _id: attractionId }, { averageRating: average, ratingCount: count });
  return { average, count };
}

// GET /api/reviews?attraction=<id>&sort=newest|highest|lowest&page=&limit=   (public)
exports.listReviews = async (req, res) => {
  try {
    const attraction = req.query.attraction;
    if (!isObjectId(attraction)) return fail(res, 400, 'VALIDATION_ERROR', 'A valid attraction id is required.');

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const sort = SORTS[req.query.sort] || SORTS.newest;

    const [items, summary] = await Promise.all([
      Review.find({ attraction })
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .select(REVIEW_FIELDS)
        .lean(),
      getSummary(attraction),
    ]);

    return ok(res, {
      items,
      summary,
      pagination: { page, limit, total: summary.count, totalPages: Math.max(Math.ceil(summary.count / limit), 1) },
    });
  } catch (e) {
    return serverError(res, 'listReviews', e);
  }
};

// GET /api/reviews/my[?attraction=<id>]   (logged in)
exports.listMyReviews = async (req, res) => {
  try {
    const filter = { user: req.user.id };
    if (req.query.attraction !== undefined) {
      if (!isObjectId(req.query.attraction)) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid attraction id.');
      filter.attraction = req.query.attraction;
    }
    const items = await Review.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .select(REVIEW_FIELDS)
      .populate('attraction', 'name town district')
      .lean();
    return ok(res, { items });
  } catch (e) {
    return serverError(res, 'listMyReviews', e);
  }
};

// POST /api/reviews   { attractionId, rating, text? }   (logged in)
exports.createReview = async (req, res) => {
  try {
    const { attractionId } = req.body || {};
    if (!isObjectId(attractionId)) return fail(res, 400, 'VALIDATION_ERROR', 'A valid attraction id is required.');

    const rating = parseRating(req.body.rating);
    if (rating === null) return fail(res, 400, 'VALIDATION_ERROR', 'Rating must be a whole number from 1 to 5.');

    let text = '';
    if (req.body.text !== undefined) {
      text = parseText(req.body.text);
      if (text === null) return fail(res, 400, 'VALIDATION_ERROR', `Review text must be text of at most ${MAX_TEXT} characters.`);
    }

    // Only approved (publicly visible) attractions can be reviewed
    const exists = await Attraction.exists({ _id: attractionId, status: 'approved' });
    if (!exists) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');

    let review;
    try {
      review = await Review.create({
        user: req.user.id,
        userName: req.user.name,
        attraction: attractionId,
        rating,
        text,
      });
    } catch (e) {
      if (e.code === 11000) {
        return fail(res, 409, 'DUPLICATE_REVIEW', 'You have already reviewed this attraction. Edit your existing review instead.');
      }
      throw e;
    }

    const summary = await syncAttractionRating(attractionId);
    return ok(res, { review, summary }, 201);
  } catch (e) {
    return serverError(res, 'createReview', e);
  }
};

// PUT /api/reviews/:id   { rating?, text? }   (owner only)
exports.updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid review id.');

    const body = req.body || {};
    const changes = {};
    if (body.rating !== undefined) {
      const rating = parseRating(body.rating);
      if (rating === null) return fail(res, 400, 'VALIDATION_ERROR', 'Rating must be a whole number from 1 to 5.');
      changes.rating = rating;
    }
    if (body.text !== undefined) {
      const text = parseText(body.text);
      if (text === null) return fail(res, 400, 'VALIDATION_ERROR', `Review text must be text of at most ${MAX_TEXT} characters.`);
      changes.text = text;
    }
    if (Object.keys(changes).length === 0) return fail(res, 400, 'VALIDATION_ERROR', 'Nothing to update.');

    const review = await Review.findById(id);
    if (!review) return fail(res, 404, 'NOT_FOUND', 'Review not found.');
    if (String(review.user) !== req.user.id) {
      return fail(res, 403, 'FORBIDDEN', 'You can only edit your own reviews.');
    }

    review.set(changes);
    review.edited = true;
    await review.save();

    const summary = await syncAttractionRating(review.attraction);
    return ok(res, { review, summary });
  } catch (e) {
    return serverError(res, 'updateReview', e);
  }
};

// DELETE /api/reviews/:id   (owner, or an admin moderating)
exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid review id.');

    const review = await Review.findById(id);
    if (!review) return fail(res, 404, 'NOT_FOUND', 'Review not found.');
    if (String(review.user) !== req.user.id && req.user.role !== 'admin') {
      return fail(res, 403, 'FORBIDDEN', 'You can only delete your own reviews.');
    }

    await review.deleteOne();
    const summary = await syncAttractionRating(review.attraction);
    return ok(res, { deleted: true, summary });
  } catch (e) {
    return serverError(res, 'deleteReview', e);
  }
};
