const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// PROTECT: requires a valid access token in the "Authorization: Bearer <token>" header.
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new AppError('You are not logged in', 401);
  const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_ACCESS_SECRET); // throws on bad/expired token
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError('The user for this token no longer exists', 401);
  if (user.isBlocked) throw new AppError('Your account has been blocked by an admin', 403);
  req.user = user;
  next();
});

// RBAC: allows only the listed roles, e.g. restrictTo('admin').
const restrictTo = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) return next(new AppError('You do not have permission to do this', 403));
  next();
};

module.exports = { protect, restrictTo };
