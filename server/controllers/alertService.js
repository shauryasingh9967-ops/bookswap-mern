const Wishlist = require('../models/Wishlist');
const Alert = require('../models/Alert');
const escapeRegex = require('../utils/escapeRegex');

// UNIQUE TWIST 2: when a book is listed, notify every user whose wishlist matches it.
// A wishlist entry matches when its keyword appears in the title/author AND
// its (optional) branch / semester equal the book's.
const createWishlistAlerts = async (book) => {
  const haystack = `${book.title} ${book.author}`.toLowerCase();
  const candidates = await Wishlist.find({
    user: { $ne: book.owner },
    $and: [
      { $or: [{ branch: { $exists: false } }, { branch: null }, { branch: book.branch }] },
      { $or: [{ semester: { $exists: false } }, { semester: null }, { semester: book.semester }] },
    ],
  });
  const matches = candidates.filter((w) => haystack.includes(w.wantedTitle));
  const seenUsers = new Set();
  const docs = [];
  for (const w of matches) {
    const uid = String(w.user);
    if (seenUsers.has(uid)) continue; // one alert per user per book
    seenUsers.add(uid);
    docs.push({
      user: w.user, book: book._id, type: 'wishlist_match',
      message: `"${book.title}" matching your wishlist "${w.wantedTitle}" was just listed (${book.branch}, Sem ${book.semester})`,
    });
  }
  if (docs.length) await Alert.insertMany(docs);
  return docs.length;
};

module.exports = { createWishlistAlerts, escapeRegex };
