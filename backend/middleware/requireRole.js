// Allows a route only for certain roles. Secure by default: with no logged-in user it answers 401.
// The auth teammate's login middleware must set:  req.user = { id, role }
// role is 'tourist' | 'contributor' | 'admin'
module.exports = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You do not have permission to do this.' } });
  }
  next();
};
