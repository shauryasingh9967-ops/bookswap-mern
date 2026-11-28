const mongoose = require('mongoose');
const User = require('../models/User');
const Book = require('../models/Book');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');

// GET /api/admin/stats  (a) dashboard aggregation using $facet (several pipelines, one round trip)
exports.getStats = asyncHandler(async (_req, res) => {
  const [bookFacets] = await Book.aggregate([
    { $facet: {
      totals: [{ $group: { _id: null, total: { $sum: 1 }, sold: { $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] } } } }],
      perBranch: [{ $group: { _id: '$branch', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $project: { _id: 0, branch: '$_id', count: 1 } }],
      topSemesters: [{ $group: { _id: '$semester', count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } }, { $limit: 5 }, { $project: { _id: 0, semester: '$_id', count: 1 } }],
    } },
  ]);
  const requestsByStatus = await Request.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
  const totalUsers = await User.countDocuments();
  res.json({
    success: true,
    stats: {
      totalUsers,
      totalBooks: bookFacets.totals[0]?.total || 0,
      soldBooks: bookFacets.totals[0]?.sold || 0,
      requestsByStatus,
      booksPerBranch: bookFacets.perBranch,
      topSemesters: bookFacets.topSemesters,
    },
  });
});

// GET /api/admin/users?search=
exports.getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, users });
});

// PATCH /api/admin/users/:id/block  body: { isBlocked: boolean }
exports.setBlocked = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid user id', 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be blocked', 400);
  user.isBlocked = typeof req.body.isBlocked === 'boolean' ? req.body.isBlocked : !user.isBlocked;
  if (user.isBlocked) user.refreshTokenHash = undefined; // kill their session
  await user.save();
  res.json({ success: true, user });
});

// GET /api/admin/books - all listings (any status) for moderation
exports.getAllBooks = asyncHandler(async (_req, res) => {
  const books = await Book.find().sort({ createdAt: -1 }).limit(200).populate('owner', 'name email');
  res.json({ success: true, books });
});
