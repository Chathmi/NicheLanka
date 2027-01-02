const Inquiry = require('../models/Inquiry');
const { ok, fail, serverError, isObjectId } = require('../utils/http');

const LIMITS = { name: 100, email: 150, phone: 30, subject: 150, message: 2000 };
const REQUIRED = ['name', 'email', 'subject', 'message'];

// POST /api/inquiries (public). Only the listed fields are saved, so status and replies cannot be set.
async function createInquiry(req, res) {
  try {
    const body = req.body || {};
    const data = {};
    for (const [field, max] of Object.entries(LIMITS)) {
      const value = body[field] === undefined ? '' : body[field];
      if (typeof value !== 'string') return fail(res, 400, 'VALIDATION_ERROR', `Invalid ${field}.`);
      data[field] = value.trim();
      if (REQUIRED.includes(field) && !data[field]) return fail(res, 400, 'VALIDATION_ERROR', `Please enter your ${field}.`);
      if (data[field].length > max) return fail(res, 400, 'VALIDATION_ERROR', `The ${field} must be ${max} characters or fewer.`);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail(res, 400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
    if (isObjectId(body.attraction)) data.attraction = body.attraction;

    const inquiry = await Inquiry.create(data);
    return ok(res, { id: String(inquiry._id) }, 201);
  } catch (error) {
    return serverError(res, 'createInquiry', error);
  }
}

module.exports = { createInquiry };
