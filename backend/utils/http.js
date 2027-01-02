// Response helpers matching the { success, data } / { success, error } shape used across the API
exports.ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

exports.fail = (res, status, code, message) =>
  res.status(status).json({ success: false, error: { code, message } });

exports.serverError = (res, label, error) => {
  console.error(`${label}:`, error.message);
  return exports.fail(res, 500, 'SERVER_ERROR', 'Something went wrong. Please try again.');
};

// Strict 24-hex ObjectId check (mongoose.isValidObjectId also accepts any 12-char string)
exports.isObjectId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);
