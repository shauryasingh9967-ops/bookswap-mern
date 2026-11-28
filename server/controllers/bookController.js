const mongoose = require('mongoose');
const Book = require('../models/Book');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { createWishlistAlerts } = require('./alertService');

const BOOK_FIELDS = ['title', 'author', 'branch', 'semester', 'condition', 'listingType', 'price', 'exchangeFor', 'description', 'imageUrl'];
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const SORTS = {
  newest: { createdAt: -1 }, oldest: { createdAt: 1 },
  priceAsc: { price: 1, createdAt: -1 }, priceDesc: { price: -1, createdAt: -1 },
};

// Builds the Mongo filter from query-string params (shared by browse + semester feed).
const buildFilter = (q) => {
  const f = {};
  if (q.branch) f.branch = q.branch;
  if (q.semester) f.semester = Number(q.semester);
  if (q.condition) f.condition = q.condition;
  if (q.listingType) f.listingType = q.listingType;
  if (q.status) f.status = q.status; else f.status = { $in: ['available', 'reserved'] };
  if (q.minPrice || q.maxPrice) {
    f.price = {};
    if (q.minPrice) f.price.$gte = Number(q.minPrice);
    if (q.maxPrice) f.price.$lte = Number(q.maxPrice);
  }
  if (q.owner) f.owner = q.owner;
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    f.$or = [{ title: rx }, { author: rx }]; // partial-match friendly; the text index serves $text queries too
  }
  return f;
};

const paginate = async (filter, q, defaultSort = 'newest') => {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || 12));
  const sort = SORTS[q.sort] || SORTS[defaultSort];
  const [books, total] = await Promise.all([
    Book.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('owner', 'name college branch semester'),
    Book.countDocuments(filter),
  ]);
  return { books, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
};

// GET /api/books  (public)
exports.getBooks = asyncHandler(async (req, res) => {
  const { books, pagination } = await paginate(buildFilter(req.query), req.query);
  res.json({ success: true, books, pagination });
});

// GET /api/books/for-me  (UNIQUE TWIST 1: "Books for my semester")
exports.getBooksForMySemester = asyncHandler(async (req, res) => {
  const { branch, semester } = req.user;
  if (!branch || !semester) {
    return res.json({ success: true, profileIncomplete: true, books: [], pagination: { page: 1, limit: 12, total: 0, pages: 1 } });
  }
  const filter = { branch, semester, owner: { $ne: req.user._id }, status: { $in: ['available', 'reserved'] } };
  const { books, pagination } = await paginate(filter, req.query);
  res.json({ success: true, profileIncomplete: false, branch, semester, books, pagination });
});

// GET /api/books/mine
exports.getMyBooks = asyncHandler(async (req, res) => {
  const books = await Book.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, books });
});

// GET /api/books/:id (public)
exports.getBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).populate('owner', 'name college branch semester createdAt');
  if (!book) throw new AppError('Book not found', 404);
  // similar books: same branch, same semester first, never the book itself
  const similar = await Book.find({
    _id: { $ne: book._id }, branch: book.branch, status: { $in: ['available', 'reserved'] },
  }).sort({ createdAt: -1 }).limit(30);
  // same semester first, then the rest of the branch
  const ranked = [...similar.filter((b) => b.semester === book.semester), ...similar.filter((b) => b.semester !== book.semester)];
  res.json({ success: true, book, similar: ranked.slice(0, 4) });
});

// POST /api/books
exports.createBook = asyncHandler(async (req, res) => {
  const data = pick(req.body, BOOK_FIELDS);
  if (data.listingType === 'exchange') delete data.price;
  if (data.listingType === 'sell') delete data.exchangeFor;
  const book = await Book.create({ ...data, owner: req.user._id });
  const alertsCreated = await createWishlistAlerts(book); // fire the wishlist alert logic
  res.status(201).json({ success: true, book, alertsCreated });
});

const loadOwnedBook = async (req) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new AppError('Book not found', 404);
  const isOwner = String(book.owner) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') throw new AppError('You can only modify your own books', 403);
  return book;
};

// PUT /api/books/:id
exports.updateBook = asyncHandler(async (req, res) => {
  const book = await loadOwnedBook(req);
  if (String(book.owner) !== String(req.user._id)) throw new AppError('You can only edit your own books', 403);
  Object.assign(book, pick(req.body, BOOK_FIELDS));
  if (book.listingType === 'exchange') book.price = undefined;
  if (book.listingType === 'sell') book.exchangeFor = undefined;
  await book.save();
  res.json({ success: true, book });
});

// PATCH /api/books/:id/status  - owner marks a book sold (or available again)
exports.updateStatus = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new AppError('Book not found', 404);
  if (String(book.owner) !== String(req.user._id)) throw new AppError('Only the owner can change the status', 403);
  book.status = req.body.status;
  await book.save();
  if (book.status === 'sold') {
    // nobody can buy it any more: close every open request
    await Request.updateMany({ book: book._id, status: 'pending' }, { status: 'rejected' });
  }
  res.json({ success: true, book });
});

// DELETE /api/books/:id  (owner or admin)
exports.deleteBook = asyncHandler(async (req, res) => {
  const book = await loadOwnedBook(req);
  await Request.deleteMany({ book: book._id });
  await book.deleteOne();
  res.json({ success: true, message: 'Book deleted' });
});

// ---------- AGGREGATIONS ----------

// GET /api/books/stats/mine  (b) per-user listing stats
exports.myListingStats = asyncHandler(async (req, res) => {
  const uid = new mongoose.Types.ObjectId(req.user._id);
  const [books] = await Book.aggregate([
    { $match: { owner: uid } },
    { $group: {
      _id: null,
      total: { $sum: 1 },
      sold: { $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] } },
      available: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } },
      reserved: { $sum: { $cond: [{ $eq: ['$status', 'reserved'] }, 1, 0] } },
    } },
  ]);
  const pendingRequests = await Request.countDocuments({ owner: uid, status: 'pending' });
  res.json({ success: true, stats: { total: books?.total || 0, sold: books?.sold || 0, available: books?.available || 0, reserved: books?.reserved || 0, pendingRequests } });
});

// GET /api/books/stats/price-by-branch  (c) avg / min / max price per branch
exports.priceByBranch = asyncHandler(async (_req, res) => {
  const stats = await Book.aggregate([
    { $match: { listingType: 'sell', price: { $ne: null } } },
    { $group: { _id: '$branch', avgPrice: { $avg: '$price' }, minPrice: { $min: '$price' }, maxPrice: { $max: '$price' }, count: { $sum: 1 } } },
    { $project: { _id: 0, branch: '$_id', avgPrice: { $round: ['$avgPrice', 0] }, minPrice: 1, maxPrice: 1, count: 1 } },
    { $sort: { branch: 1 } },
  ]);
  res.json({ success: true, stats });
});

// GET /api/books/stats/public - live counters for the landing page
exports.publicStats = asyncHandler(async (_req, res) => {
  const User = require('../models/User');
  const [books, students, swaps] = await Promise.all([
    Book.countDocuments(),
    User.countDocuments({ role: 'student' }),
    Request.countDocuments({ status: 'accepted' }),
  ]);
  const sold = await Book.countDocuments({ status: 'sold' });
  res.json({ success: true, stats: { books, students, swaps: Math.max(swaps, sold) } });
});
