const jwt = require('jsonwebtoken');
const User = require('../models/User');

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

async function requireAuth(req, res, next) { 
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      sendError(res, 401, 'AUTH_REQUIRED', 'Authentication Required');
      return;
    }
    if (!authHeader.startsWith('Bearer ')) {
      sendError(res, 401, 'AUTH_REQUIRED', 'Authentication Required.');
      return;
    }
    const token = authHeader.slice(7);

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    }
    catch (error) {
      sendError(res, 401, 'INVALID_TOKEN', 'Invalid or Expired Token');
      return;
    }
    const user = await User.findById(decoded.sub);
    if (!user) {
      sendError(res, 401, 'INVALID_TOKEN', 'Invalid or Expired Token');
      return;
    }
    if (user.status === 'suspended') {
      sendError(res, 403, 'ACCOUNT_SUSPENDED', 'This account is suspended.');
      return;
    }
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };
    next();
  }
  catch (error) { 
    next(error);
  }
}
function requireRole(role) { 
  return function (req, res, next) {
    if (req.user.role !== role) {
      sendError(res, 403, 'FORBIDDEN', 'You do not have permission to perform this operation');
      return;
    }
    next(); 
  };
}

module.exports = { requireAuth, requireRole };