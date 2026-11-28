const mongoose = require('mongoose');
const { BRANCHES, SEMESTERS } = require('../config/constants');

const wishlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // keyword matched against book title/author, e.g. "operating system"
    wantedTitle: { type: String, required: [true, 'Enter the book you want'], trim: true, lowercase: true, maxlength: 100 },
    branch: { type: String, enum: BRANCHES },
    semester: { type: Number, enum: SEMESTERS },
  },
  { timestamps: true }
);

// One wishlist entry per user per keyword.
wishlistSchema.index({ user: 1, wantedTitle: 1 }, { unique: true });
wishlistSchema.index({ branch: 1, semester: 1 });

module.exports = mongoose.model('Wishlist', wishlistSchema);
