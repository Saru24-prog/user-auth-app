require('../models/Group');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const { getEffectivePermissions } = require('../utils/permission');

const TIMEOUT_MS = (Number(process.env.SESSION_TIMEOUT_MINUTES) || 15) * 60 * 1000;

async function auth(req, res, next) {
  try {
    // 1. Get the token from the "Authorization: Bearer <token>" header
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Not logged in', code: 'NO_TOKEN' });

    // 2. Check the token is real and not changed
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: 'Invalid or expired token', code: 'TOKEN_INVALID' });
    }

    // 3. Check the session still exists (not logged out)
    const session = await Session.findById(payload.sessionId);
    if (!session) {
      return res.status(401).json({ message: 'Session ended. Please log in again.', code: 'SESSION_ENDED' });
    }

    // 4. SESSION TIMEOUT: inactive too long?
    if (Date.now() - session.lastActivity.getTime() > TIMEOUT_MS) {
      await session.deleteOne();
      return res.status(401).json({ message: 'Session timed out due to inactivity', code: 'SESSION_TIMEOUT' });
    }

    // 5. Load the user fresh from the database (with group permissions)
    const user = await User.findById(payload.userId).populate('group');
    if (!user || !user.isActive) {
      await session.deleteOne();
      return res.status(401).json({ message: 'Account not active', code: 'USER_INACTIVE' });
    }

    // 6. User is active, so update last activity time
    session.lastActivity = new Date();
    await session.save();

    // 7. Attach user + permissions for the next steps
    req.user = user;
    req.authSession = session;
    req.permissions = getEffectivePermissions(user);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = auth;