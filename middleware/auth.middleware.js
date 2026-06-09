function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'אין חיבור. יש להיכנס.' });
}

module.exports = {
  requireAuth
};
