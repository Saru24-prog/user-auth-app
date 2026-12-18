const mongoose = require('mongoose');
const permissionSchema = require('./permissionSchema');

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    permissions: [permissionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Group', groupSchema);