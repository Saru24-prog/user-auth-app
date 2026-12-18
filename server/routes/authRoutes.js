require('../models/Group'); // registers the Group model so populate('group') works
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const auth = require('../middleware/auth');
const { getEffectivePermissions } = require('../utils/permission');

const router = express.Router();
const TIMEOUT_MIN = Number(process.env.SESSION_TIMEOUT_MINUTES) || 15;

// Safe user info to send to the frontend (no password)
const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role,
  group: u.group ? { id: u.group._id, name: u.group.name } : null,
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password').populate('group');

    // Same message for wrong email or wrong password (don't tell attackers which one)
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'Account is disabled' });

    const session = await Session.create({ user: user._id });
    const token = jwt.sign(
      { userId: user._id, sessionId: session._id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' } // absolute maximum, even if active
    );

    res.json({
      token,
      user: publicUser(user),
      permissions: getEffectivePermissions(user),
      sessionTimeoutMinutes: TIMEOUT_MIN,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me: current user + latest permissions
router.get('/me', auth, (req, res) => {
  res.json({
    user: publicUser(req.user),
    permissions: req.permissions,
    sessionTimeoutMinutes: TIMEOUT_MIN,
  });
});

// POST /api/auth/logout: end this session
router.post('/logout', auth, async (req, res, next) => {
  try {
    await req.authSession.deleteOne();
    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;