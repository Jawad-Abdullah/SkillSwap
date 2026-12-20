// Stop protected API requests when there is no signed-in user.
function isLoggedIn(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  return next();
}

module.exports = isLoggedIn;
