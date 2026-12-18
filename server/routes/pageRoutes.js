const express = require('express');
const Record = require('../models/Record');
const auth = require('../middleware/auth');
const { checkPermission } = require('../middleware/Permission');

const router = express.Router();

// Every page route needs a logged-in user
router.use(auth);

// GET /api/pages/:page  -> list records for a page
router.get('/:page', checkPermission('view'), async (req, res, next) => {
  try {
    const records = await Record.find({ page: req.params.page }).sort({ createdAt: -1 });
    res.json({ page: req.params.page, permissions: req.permissions[req.params.page], records });
  } catch (err) {
    next(err);
  }
});

// POST /api/pages/:page  -> add a record
router.post('/:page', checkPermission('add'), async (req, res, next) => {
  try {
    const { title, details } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });
    const record = await Record.create({ page: req.params.page, title, details, createdBy: req.user._id });
    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
});

// PUT /api/pages/:page/:id  -> edit a record
router.put('/:page/:id', checkPermission('edit'), async (req, res, next) => {
  try {
    const { title, details } = req.body;
    const record = await Record.findOneAndUpdate(
      { _id: req.params.id, page: req.params.page },
      { title, details },
      { new: true, runValidators: true }
    );
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pages/:page/:id  -> delete a record
router.delete('/:page/:id', checkPermission('delete'), async (req, res, next) => {
  try {
    const record = await Record.findOneAndDelete({ _id: req.params.id, page: req.params.page });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json({ message: 'Record deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
