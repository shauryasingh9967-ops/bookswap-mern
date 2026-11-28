const mongoose = require('mongoose');
const { ALERT_TYPES } = require('../config/constants');

const alertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book' },
    type: { type: String, enum: ALERT_TYPES, default: 'wishlist_match' },
    message: { type: String, required: true, maxlength: 300 },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

alertSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
