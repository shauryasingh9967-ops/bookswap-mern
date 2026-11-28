const Alert = require('../models/Alert');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/alerts -> latest 50 alerts + unread count (for the notification bell)
exports.getAlerts = asyncHandler(async (req, res) => {
  const [alerts, unread] = await Promise.all([
    Alert.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).populate('book', 'title imageUrl'),
    Alert.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ success: true, unread, alerts });
});

exports.markRead = asyncHandler(async (req, res) => {
  const alert = await Alert.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isRead: true }, { new: true });
  if (!alert) throw new AppError('Alert not found', 404);
  res.json({ success: true, alert });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const r = await Alert.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, updated: r.modifiedCount });
});
