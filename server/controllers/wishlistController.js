const Wishlist = require('../models/Wishlist');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.getWishlist = asyncHandler(async (req, res) => {
  const items = await Wishlist.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, items });
});

exports.addItem = asyncHandler(async (req, res) => {
  const { wantedTitle, branch, semester } = req.body;
  const item = await Wishlist.create({ user: req.user._id, wantedTitle, branch, semester }); // duplicate -> 409 via unique index
  res.status(201).json({ success: true, item });
});

exports.removeItem = asyncHandler(async (req, res) => {
  const item = await Wishlist.findById(req.params.id);
  if (!item) throw new AppError('Wishlist item not found', 404);
  if (String(item.user) !== String(req.user._id)) throw new AppError('Not your wishlist item', 403);
  await item.deleteOne();
  res.json({ success: true, message: 'Removed from wishlist' });
});
