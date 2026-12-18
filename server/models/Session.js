const mongoose = require('mongoose');

const TIMEOUT_MIN = Number(process.env.SESSION_TIMEOUT_MINUTES) || 15;

// One record per login. lastActivity is updated on every request.
const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lastActivity: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// MongoDB deletes old sessions automatically after the timeout
sessionSchema.index({ lastActivity: 1 }, { expireAfterSeconds: TIMEOUT_MIN * 60 });

module.exports = mongoose.model('Session', sessionSchema);