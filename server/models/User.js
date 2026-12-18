const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const permissionSchema = require('./permissionSchema');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['admin', 'manager', 'staff'], default: 'staff' },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    // Extra permissions for this one user. They override the group for that page.
    customPermissions: [permissionSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hash the password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare a typed password with the hashed one
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);