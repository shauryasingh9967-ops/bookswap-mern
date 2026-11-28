const router = require('express').Router();
const v = require('../middleware/validators');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');
const auth = require('../controllers/authController');
const books = require('../controllers/bookController');
const requests = require('../controllers/requestController');
const wishlist = require('../controllers/wishlistController');
const alerts = require('../controllers/alertController');
const admin = require('../controllers/adminController');

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }));

// ----- Auth -----
router.post('/auth/register', authLimiter, v.register, validate, auth.register);
router.post('/auth/login', authLimiter, v.login, validate, auth.login);
router.post('/auth/refresh', auth.refresh);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', protect, auth.getMe);
router.put('/auth/me', protect, v.updateProfile, validate, auth.updateMe);

// ----- Books (static paths BEFORE /:id) -----
router.get('/books', v.bookQuery, validate, books.getBooks);
router.get('/books/stats/public', books.publicStats);
router.get('/books/stats/price-by-branch', books.priceByBranch);
router.get('/books/stats/mine', protect, books.myListingStats);
router.get('/books/for-me', protect, v.bookQuery, validate, books.getBooksForMySemester);
router.get('/books/mine', protect, books.getMyBooks);
router.post('/books', protect, v.createBook, validate, books.createBook);
router.get('/books/:id', books.getBook);
router.put('/books/:id', protect, v.updateBook, validate, books.updateBook);
router.patch('/books/:id/status', protect, v.bookStatus, validate, books.updateStatus);
router.delete('/books/:id', protect, books.deleteBook);

// ----- Requests -----
router.post('/requests', protect, v.createRequest, validate, requests.createRequest);
router.get('/requests/incoming', protect, requests.incoming);
router.get('/requests/sent', protect, requests.sent);
router.patch('/requests/:id/accept', protect, requests.accept);
router.patch('/requests/:id/reject', protect, requests.reject);
router.patch('/requests/:id/cancel', protect, requests.cancel);

// ----- Wishlist -----
router.get('/wishlist', protect, wishlist.getWishlist);
router.post('/wishlist', protect, v.wishlist, validate, wishlist.addItem);
router.delete('/wishlist/:id', protect, wishlist.removeItem);

// ----- Alerts -----
router.get('/alerts', protect, alerts.getAlerts);
router.patch('/alerts/read-all', protect, alerts.markAllRead);
router.patch('/alerts/:id/read', protect, alerts.markRead);

// ----- Admin (RBAC) -----
router.use('/admin', protect, restrictTo('admin'));
router.get('/admin/stats', admin.getStats);
router.get('/admin/users', admin.getUsers);
router.patch('/admin/users/:id/block', admin.setBlocked);
router.get('/admin/books', admin.getAllBooks);
router.delete('/admin/books/:id', books.deleteBook);

module.exports = router;
