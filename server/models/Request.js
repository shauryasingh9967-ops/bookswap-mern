const mongoose = require('mongoose');
const { REQUEST_STATUS } = require('../config/constants');

const requestSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: REQUEST_STATUS, default: 'pending' },
  },
  { timestamps: true }
);

// A user can have only ONE pending request per book (enforced by the database itself).
requestSchema.index(
  { book: 1, requester: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
requestSchema.index({ owner: 1, status: 1 });
requestSchema.index({ requester: 1, createdAt: -1 });

module.exports = mongoose.model('Request', requestSchema);
