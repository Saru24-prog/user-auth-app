const mongoose = require('mongoose');
const PAGES = require('../config/pages');

// One page permission: which actions are allowed on this page
const permissionSchema = new mongoose.Schema(
  {
    page:   { type: String, enum: PAGES, required: true },
    view:   { type: Boolean, default: false },
    add:    { type: Boolean, default: false },
    edit:   { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false }
);

module.exports = permissionSchema;