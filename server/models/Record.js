const mongoose = require('mongoose');
const PAGES = require('../config/pages');

const recordSchema = new mongoose.Schema(
  {
    page: { type: String, enum: PAGES, required: true },
    title: { type: String, required: true, trim: true },
    details: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Record', recordSchema);