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

module.exports = { sendError };