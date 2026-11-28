const mongoose = require('mongoose');
const { BRANCHES, SEMESTERS, CONDITIONS, LISTING_TYPES, BOOK_STATUS } = require('../config/constants');

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    author: { type: String, required: [true, 'Author is required'], trim: true, maxlength: 100 },
    branch: { type: String, required: [true, 'Branch is required'], enum: BRANCHES },
    semester: { type: Number, required: [true, 'Semester is required'], enum: SEMESTERS },
    condition: { type: String, required: [true, 'Condition is required'], enum: CONDITIONS },
    listingType: { type: String, required: true, enum: LISTING_TYPES, default: 'sell' },
    price: {
      type: Number, min: [0, 'Price cannot be negative'],
      // price is mandatory only for "sell" listings
      required: [function () { return this.listingType === 'sell'; }, 'Price is required for books that are for sale'],
    },
    exchangeFor: {
      type: String, trim: true, maxlength: 150,
      required: [function () { return this.listingType === 'exchange'; }, 'Tell us what you want in exchange'],
    },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: BOOK_STATUS, default: 'available' },
  },
  { timestamps: true }
);

// Indexes: full-word text search, branch+semester browsing, owner dashboard, newest-first listing.
bookSchema.index({ title: 'text', author: 'text' });
bookSchema.index({ branch: 1, semester: 1 });
bookSchema.index({ owner: 1, createdAt: -1 });
bookSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Book', bookSchema);
