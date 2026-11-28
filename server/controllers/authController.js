const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  REFRESH_COOKIE, signAccessToken, signRefreshToken, hashToken, setRefreshCookie, clearRefreshCookie,
} = require('../utils/tokens');

// Issues a new access + refresh pair; stores only the refresh-token HASH in the DB.
const issueTokens = async (user, res) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await User.updateOne({ _id: user._id }, { refreshTokenHash: hashToken(refreshToken) });
  setRefreshCookie(res, refreshToken);
  return accessToken;
};

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, branch, semester, college } = req.body;
  // role is NEVER taken from the request: everyone who signs up is a student.
  const user = await User.create({ name, email, password, branch, semester, college, role: 'student' });
  const accessToken = await issueTokens(user, res);
  res.status(201).json({ success: true, accessToken, user });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Incorrect email or password', 401);
  if (user.isBlocked) throw new AppError('Your account has been blocked by an admin', 403);
  const accessToken = await issueTokens(user, res);
  res.json({ success: true, accessToken, user });
});

// POST /api/auth/refresh  - reads the httpOnly cookie, ROTATES the refresh token.
exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (!token) throw new AppError('No refresh token. Please log in', 401);
  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  // If the hash does not match, the token was already used/rotated or the user logged out -> reject (reuse detection).
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    if (user) await User.updateOne({ _id: user._id }, { $unset: { refreshTokenHash: 1 } });
    clearRefreshCookie(res);
    throw new AppError('Refresh token is invalid or already used. Please log in again', 401);
  }
  if (user.isBlocked) throw new AppError('Your account has been blocked by an admin', 403);
  const accessToken = await issueTokens(user, res);
  res.json({ success: true, accessToken, user });
});

// POST /api/auth/logout - invalidates the refresh token server-side and clears the cookie.
exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      await User.updateOne({ _id: decoded.id }, { $unset: { refreshTokenHash: 1 } });
    } catch (_) { /* expired/invalid token: nothing to invalidate */ }
  }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => res.json({ success: true, user: req.user }));

// PUT /api/auth/me
exports.updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'branch', 'semester', 'college'];
  allowed.forEach((f) => { if (req.body[f] !== undefined) req.user[f] = req.body[f] === '' ? undefined : req.body[f]; });
  await req.user.save();
  res.json({ success: true, user: req.user });
});
