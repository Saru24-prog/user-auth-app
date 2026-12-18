const PAGES = require('../config/pages');

// Checks if the logged-in user can do `action` on the page in the URL.
// Must run AFTER the auth middleware (needs req.permissions).
function checkPermission(action) {
  return (req, res, next) => {
    const page = req.params.page;

    if (!PAGES.includes(page)) {
      return res.status(404).json({ message: 'Page not found' });
    }

    const perm = req.permissions[page];
    if (!perm || !perm[action]) {
      return res.status(403).json({
        message: `You do not have ${action} permission for ${page}`,
        code: 'FORBIDDEN',
      });
    }
    next();
  };
}

// Only admins can pass (used for managing users and permissions)
function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only', code: 'ADMIN_ONLY' });
  }
  next();
}

module.exports = { checkPermission, requireAdmin };