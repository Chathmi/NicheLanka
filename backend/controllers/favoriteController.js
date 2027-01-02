const Favorite = require('../models/Favorite');
const Attraction = require('../models/Attraction');
const { ok, fail, serverError, isObjectId } = require('../utils/http');

const CARD_FIELDS =
  'name description district town category activities facilities images featured averageRating ratingCount';

// GET /api/favorites   -> the user's saved attractions (only ones still approved)
exports.listFavorites = async (req, res) => {
  try {
    const rows = await Favorite.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate({ path: 'attraction', match: { status: 'approved' }, select: CARD_FIELDS })
      .lean();
    const items = rows.filter((r) => r.attraction).map((r) => ({ ...r.attraction, savedAt: r.createdAt }));
    return ok(res, { items });
  } catch (e) {
    return serverError(res, 'listFavorites', e);
  }
};

// GET /api/favorites/ids   -> just the ids, so the UI can fill hearts cheaply
exports.listFavoriteIds = async (req, res) => {
  try {
    const rows = await Favorite.find({ user: req.user.id }).select('attraction').lean();
    return ok(res, { attractionIds: rows.map((r) => String(r.attraction)) });
  } catch (e) {
    return serverError(res, 'listFavoriteIds', e);
  }
};

// POST /api/favorites   { attractionId }
exports.addFavorite = async (req, res) => {
  try {
    const { attractionId } = req.body || {};
    if (!isObjectId(attractionId)) return fail(res, 400, 'VALIDATION_ERROR', 'A valid attraction id is required.');

    const exists = await Attraction.exists({ _id: attractionId, status: 'approved' });
    if (!exists) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');

    try {
      const favorite = await Favorite.create({ user: req.user.id, attraction: attractionId });
      return ok(res, { favorite }, 201);
    } catch (e) {
      if (e.code === 11000) return fail(res, 409, 'ALREADY_FAVORITED', 'This attraction is already in your favorites.');
      throw e;
    }
  } catch (e) {
    return serverError(res, 'addFavorite', e);
  }
};

// DELETE /api/favorites/:attractionId
exports.removeFavorite = async (req, res) => {
  try {
    const { attractionId } = req.params;
    if (!isObjectId(attractionId)) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid attraction id.');

    const result = await Favorite.deleteOne({ user: req.user.id, attraction: attractionId });
    if (result.deletedCount === 0) return fail(res, 404, 'NOT_FOUND', 'This attraction is not in your favorites.');
    return ok(res, { removed: true });
  } catch (e) {
    return serverError(res, 'removeFavorite', e);
  }
};
