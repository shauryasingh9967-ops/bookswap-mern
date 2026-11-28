// Single source of truth for enums used by models, validators and the seed script.
module.exports = {
  BRANCHES: ['CSE', 'ECE', 'ME', 'CE', 'EE', 'IT'],
  SEMESTERS: [1, 2, 3, 4, 5, 6, 7, 8],
  CONDITIONS: ['New', 'Good', 'Fair', 'Poor'],
  LISTING_TYPES: ['sell', 'exchange'],
  BOOK_STATUS: ['available', 'reserved', 'sold'],
  REQUEST_STATUS: ['pending', 'accepted', 'rejected', 'cancelled'],
  ROLES: ['student', 'admin'],
  ALERT_TYPES: ['wishlist_match', 'request_received', 'request_accepted', 'request_rejected'],
};
