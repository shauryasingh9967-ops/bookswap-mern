const Book = require('../models/Book');
const Request = require('../models/Request');
const Alert = require('../models/Alert');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const populateReq = (q) => q.populate('book', 'title author imageUrl price listingType status branch semester')
  .populate('requester', 'name email college').populate('owner', 'name email college');

// POST /api/requests  - send a request for a book
exports.createRequest = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.body.bookId);
  if (!book) throw new AppError('Book not found', 404);
  if (String(book.owner) === String(req.user._id)) throw new AppError('You cannot request your own book', 400);
  if (book.status !== 'available') throw new AppError('This book is no longer available', 409);
  const exists = await Request.findOne({ book: book._id, requester: req.user._id, status: 'pending' });
  if (exists) throw new AppError('You already have a pending request for this book', 409);
  const request = await Request.create({ book: book._id, requester: req.user._id, owner: book.owner, message: req.body.message });
  await Alert.create({ user: book.owner, book: book._id, type: 'request_received', message: `${req.user.name} requested your book "${book.title}"` });
  res.status(201).json({ success: true, request: await populateReq(Request.findById(request._id)) });
});

// GET /api/requests/incoming
exports.incoming = asyncHandler(async (req, res) => {
  const requests = await populateReq(Request.find({ owner: req.user._id }).sort({ createdAt: -1 }));
  res.json({ success: true, requests });
});

// GET /api/requests/sent
exports.sent = asyncHandler(async (req, res) => {
  const requests = await populateReq(Request.find({ requester: req.user._id }).sort({ createdAt: -1 }));
  res.json({ success: true, requests });
});

const loadRequest = async (id) => {
  const r = await Request.findById(id).populate('book');
  if (!r) throw new AppError('Request not found', 404);
  return r;
};

// PATCH /api/requests/:id/accept - owner only. Reserves the book and auto-rejects other pending requests.
exports.accept = asyncHandler(async (req, res) => {
  const r = await loadRequest(req.params.id);
  if (String(r.owner) !== String(req.user._id)) throw new AppError('Only the book owner can accept requests', 403);
  if (r.status !== 'pending') throw new AppError(`Request is already ${r.status}`, 409);
  if (r.book.status !== 'available') throw new AppError('This book is no longer available', 409);
  r.status = 'accepted';
  await r.save();
  await Book.updateOne({ _id: r.book._id }, { status: 'reserved' });
  const others = await Request.find({ book: r.book._id, status: 'pending', _id: { $ne: r._id } });
  await Request.updateMany({ _id: { $in: others.map((o) => o._id) } }, { status: 'rejected' });
  await Alert.insertMany([
    { user: r.requester, book: r.book._id, type: 'request_accepted', message: `Your request for "${r.book.title}" was accepted!` },
    ...others.map((o) => ({ user: o.requester, book: r.book._id, type: 'request_rejected', message: `Your request for "${r.book.title}" was declined (book reserved for someone else)` })),
  ]);
  res.json({ success: true, request: await populateReq(Request.findById(r._id)), autoRejected: others.length });
});

// PATCH /api/requests/:id/reject - owner only
exports.reject = asyncHandler(async (req, res) => {
  const r = await loadRequest(req.params.id);
  if (String(r.owner) !== String(req.user._id)) throw new AppError('Only the book owner can reject requests', 403);
  if (r.status !== 'pending') throw new AppError(`Request is already ${r.status}`, 409);
  r.status = 'rejected';
  await r.save();
  await Alert.create({ user: r.requester, book: r.book._id, type: 'request_rejected', message: `Your request for "${r.book.title}" was declined` });
  res.json({ success: true, request: await populateReq(Request.findById(r._id)) });
});

// PATCH /api/requests/:id/cancel - requester only
exports.cancel = asyncHandler(async (req, res) => {
  const r = await loadRequest(req.params.id);
  if (String(r.requester) !== String(req.user._id)) throw new AppError('Only the requester can cancel this request', 403);
  if (!['pending', 'accepted'].includes(r.status)) throw new AppError(`Request is already ${r.status}`, 409);
  // cancelling an accepted request frees the book again
  if (r.status === 'accepted' && r.book.status === 'reserved') await Book.updateOne({ _id: r.book._id }, { status: 'available' });
  r.status = 'cancelled';
  await r.save();
  res.json({ success: true, request: await populateReq(Request.findById(r._id)) });
});
