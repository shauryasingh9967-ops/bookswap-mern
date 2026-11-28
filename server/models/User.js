const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { BRANCHES, SEMESTERS, ROLES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ROLES, default: 'student' },
    branch: { type: String, enum: BRANCHES },
    semester: { type: Number, enum: SEMESTERS },
    college: { type: String, trim: true, maxlength: 120 },
    refreshTokenHash: { type: String, select: false },
    isBlocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Hash the password only when it changed.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Never leak secrets in JSON responses.
userSchema.set('toJSON', {
  transform: (_doc, ret) => { delete ret.password; delete ret.refreshTokenHash; delete ret.__v; return ret; },
});

module.exports = mongoose.model('User', userSchema);
