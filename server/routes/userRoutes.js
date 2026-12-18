const express = require('express');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/Permission');
const User = require('../models/User');
const Group = require('../models/Group');
const Session = require('../models/Session');
const { sanitizePermissions } = require('../utils/sanitize');
const { getEffectivePermissions } = require('../utils/permission');

const router = express.Router();

// Every route here: must be logged in AND admin
router.use(auth, requireAdmin);

// GET /api/users: list all users with their effective permissions
router.get('/', async (req, res, next) => {
  try {
    const users = await User.find().populate('group').sort({ createdAt: 1 });
    res.json(users.map((u) => ({
      id: u._id, name: u.name, email: u.email, role: u.role, isActive: u.isActive,
      group: u.group ? { id: u.group._id, name: u.group.name } : null,
      customPermissions: u.customPermissions,
      effectivePermissions: getEffectivePermissions(u),
    })));
  } catch (err) { next(err); }
});

// POST /api/users: create a user
router.post('/', async (req, res, next) => {
  try {
    const { name, email, password, role = 'staff', group = null } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    if (!['admin', 'manager', 'staff'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (group && !(await Group.exists({ _id: group }))) return res.status(400).json({ message: 'Group not found' });

    const user = await User.create({ name, email, password, role, group });
    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already exists' });
    next(err);
  }
});

// PUT /api/users/:id/permissions: change role, group, custom permissions, active status
router.put('/:id/permissions', async (req, res, next) => {
  try {
    const { role, group, customPermissions, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Safety: an admin can't remove their own admin role or disable themselves (avoids lockout)
    const isSelf = user._id.equals(req.user._id);
    if (isSelf && ((role && role !== 'admin') || isActive === false)) {
      return res.status(400).json({ message: 'You cannot remove your own admin access' });
    }

    if (role !== undefined) {
      if (!['admin', 'manager', 'staff'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
      user.role = role;
    }
    if (group !== undefined) {
      if (group && !(await Group.exists({ _id: group }))) return res.status(400).json({ message: 'Group not found' });
      user.group = group || null;
    }
    if (customPermissions !== undefined) user.customPermissions = sanitizePermissions(customPermissions);
    if (isActive !== undefined) {
      user.isActive = !!isActive;
      if (!user.isActive) await Session.deleteMany({ user: user._id }); // log them out everywhere
    }

    await user.save();
    await user.populate('group');
    res.json({ message: 'Permissions updated', effectivePermissions: getEffectivePermissions(user) });
  } catch (err) { next(err); }
});

module.exports = router;