const express = require('express');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/Permission');
const Group = require('../models/Group');
const User = require('../models/User');
const { sanitizePermissions } = require('../utils/sanitize');

const router = express.Router();
router.use(auth, requireAdmin);

// GET /api/groups
router.get('/', async (req, res, next) => {
  try { res.json(await Group.find().sort({ name: 1 })); } catch (err) { next(err); }
});

// POST /api/groups
router.post('/', async (req, res, next) => {
  try {
    const { name, description = '', permissions = [] } = req.body;
    if (!name) return res.status(400).json({ message: 'Group name is required' });
    const group = await Group.create({ name, description, permissions: sanitizePermissions(permissions) });
    res.status(201).json(group);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Group name already exists' });
    next(err);
  }
});

// PUT /api/groups/:id: update name, description, permissions
router.put('/:id', async (req, res, next) => {
  try {
    const { name, description, permissions } = req.body;
    const update = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (permissions !== undefined) update.permissions = sanitizePermissions(permissions);

    const group = await Group.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!group) return res.status(404).json({ message: 'Group not found' });
    res.json(group);
  } catch (err) { next(err); }
});

// DELETE /api/groups/:id: users in this group lose the group (not deleted)
router.delete('/:id', async (req, res, next) => {
  try {
    const group = await Group.findByIdAndDelete(req.params.id);
    if (!group) return res.status(404).json({ message: 'Group not found' });
    await User.updateMany({ group: group._id }, { group: null });
    res.json({ message: 'Group deleted' });
  } catch (err) { next(err); }
});

module.exports = router;