const mongoose = require('mongoose');
const Attraction = require('../models/Attraction');
const { isUploadedUrl } = require('../utils/uploadPaths');
const { writeAuditLog } = require('../utils/auditLog');

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const strList = (v) => (Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, 30) : undefined);
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const fail = (res, status, code, message) =>
  res.status(status).json({ success: false, error: { code, message } });

const validationMessage = (e) => Object.values(e.errors).map((x) => x.message).join(' ');

// Copies ONLY the fields a client may set. status, ratings, createdBy are never taken from the body.
function pickAttractionInput(body = {}) {
  const out = {};
  for (const k of ['name', 'description', 'district', 'town', 'category', 'directions', 'bestTimeToVisit', 'entryFee', 'openingHours']) {
    if (body[k] !== undefined) out[k] = str(body[k]);
  }
  const activities = strList(body.activities);
  if (activities) out.activities = activities;
  const facilities = strList(body.facilities);
  if (facilities) out.facilities = facilities;

  if (Array.isArray(body.images)) {
    out.images = body.images
      .filter((i) => i && typeof i.url === 'string' && (isUploadedUrl(i.url.trim()) || /^https?:\/\//i.test(i.url.trim())))
      .slice(0, 10)
      .map((i) => ({ url: i.url.trim(), caption: str(i.caption) }));
  }
  if (Array.isArray(body.localServices)) {
    out.localServices = body.localServices
      .filter((s) => s && str(s.name))
      .slice(0, 20)
      .map((s) => ({
        type: ['guide', 'homestay', 'activity', 'other'].includes(s.type) ? s.type : 'other',
        name: str(s.name),
        description: str(s.description),
        contactInfo: str(s.contactInfo),
        address: str(s.address),
      }));
  }
  if (body.location && typeof body.location === 'object') {
    const lat = Number(body.location.latitude);
    const lng = Number(body.location.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      out.location = { latitude: lat, longitude: lng };
    }
  }
  return out;
}

const canEdit = (user, doc) =>
  user.role === 'admin' ||
  (doc.createdBy && String(doc.createdBy) === String(user.id) && doc.status === 'pending');

// GET /api/attractions/:id        (public, approved only)
exports.getAttraction = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    const item = await Attraction.findOne({ _id: req.params.id, status: 'approved' })
      .select('-createdBy -sourceContribution -__v')
      .lean();
    if (!item) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    res.json({ success: true, data: { attraction: item } });
  } catch (e) {
    console.error('getAttraction error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not load the attraction.');
  }
};

// GET /api/attractions/:id/edit   (logged in; used to fill the edit form, includes pending ones)
exports.getAttractionForEdit = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    const doc = await Attraction.findById(req.params.id).lean();
    if (!doc) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    if (!canEdit(req.user, doc)) return fail(res, 403, 'FORBIDDEN', 'You cannot edit this attraction.');
    res.json({ success: true, data: { attraction: doc } });
  } catch (e) {
    console.error('getAttractionForEdit error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not load the attraction.');
  }
};

// POST /api/attractions   (admin -> approved immediately, contributor -> pending)
exports.createAttraction = async (req, res) => {
  try {
    const doc = new Attraction({
      ...pickAttractionInput(req.body),
      createdBy: req.user.id,
      status: req.user.role === 'admin' ? 'approved' : 'pending',
    });
    await doc.save();
    res.status(201).json({ success: true, data: { attraction: doc } });
  } catch (e) {
    if (e.name === 'ValidationError') return fail(res, 400, 'VALIDATION_ERROR', validationMessage(e));
    console.error('createAttraction error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not create the attraction.');
  }
};

// PUT /api/attractions/:id   (admin: any, contributor: own + still pending)
exports.updateAttraction = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    const doc = await Attraction.findById(req.params.id);
    if (!doc) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    if (!canEdit(req.user, doc)) return fail(res, 403, 'FORBIDDEN', 'You can only edit your own pending submissions.');

    doc.set(pickAttractionInput(req.body));
    await doc.save();
    res.json({ success: true, data: { attraction: doc } });
  } catch (e) {
    if (e.name === 'ValidationError') return fail(res, 400, 'VALIDATION_ERROR', validationMessage(e));
    console.error('updateAttraction error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not update the attraction.');
  }
};

// DELETE /api/attractions/:id   (admin only)
exports.deleteAttraction = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    const doc = await Attraction.findByIdAndDelete(req.params.id);
    if (!doc) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    res.json({ success: true, data: { deleted: true } });
  } catch (e) {
    console.error('deleteAttraction error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not delete the attraction.');
  }
};

// GET /api/attractions/pending   (admin only)
exports.listPendingAttractions = async (req, res) => {
  try {
    const items = await Attraction.find({ status: 'pending' }).sort({ createdAt: 1 }).select('-__v').lean();
    res.json({ success: true, data: { items } });
  } catch (e) {
    console.error('listPendingAttractions error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not load pending attractions.');
  }
};

// PATCH /api/attractions/:id/status   (admin only)  body: { status: 'approved' | 'rejected' }
exports.setAttractionStatus = async (req, res) => {
  try {
    const status = str(req.body?.status);
    if (!['approved', 'rejected'].includes(status)) {
      return fail(res, 400, 'VALIDATION_ERROR', 'Status must be approved or rejected.');
    }
    if (!isValidId(req.params.id)) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');
    const doc = await Attraction.findById(req.params.id);
    if (!doc) return fail(res, 404, 'NOT_FOUND', 'Attraction not found.');

    const previousStatus = doc.status;
    doc.status = status;
    await doc.save();
    await writeAuditLog(req, `attraction.${status}`, 'Attraction', doc._id, { status, previousStatus });
    res.json({ success: true, data: { attraction: doc } });
  } catch (e) {
    console.error('setAttractionStatus error:', e.message);
    fail(res, 500, 'SERVER_ERROR', 'Could not update the status.');
  }
};
