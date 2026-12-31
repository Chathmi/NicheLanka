// LOCAL TESTING ONLY. Pretends a user is logged in until the real login is finished.
// Enable by putting these in backend/.env :
//   DEV_FAKE_AUTH=true
//   DEV_FAKE_ROLE=admin        (or contributor)
// It refuses to run when NODE_ENV=production. Delete this file once real auth is merged.
module.exports = (req, res, next) => {
  if (process.env.NODE_ENV === 'production') return next();
  req.user = {
    id: '000000000000000000000001', // any valid 24-char hex id
    role: process.env.DEV_FAKE_ROLE === 'contributor' ? 'contributor' : 'admin',
  };
  next();
};
