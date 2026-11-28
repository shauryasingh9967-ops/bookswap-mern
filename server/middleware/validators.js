const { body, query } = require('express-validator');
const { BRANCHES, SEMESTERS, CONDITIONS, LISTING_TYPES } = require('../config/constants');

const optionalProfile = [
  body('branch').optional({ values: 'falsy' }).isIn(BRANCHES).withMessage(`Branch must be one of ${BRANCHES.join(', ')}`),
  body('semester').optional({ values: 'falsy' }).isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8').toInt(),
  body('college').optional({ values: 'falsy' }).isLength({ max: 120 }).withMessage('College name is too long'),
];

exports.register = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ...optionalProfile,
];

exports.login = [
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

exports.updateProfile = [
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  ...optionalProfile,
];

const bookFields = (isCreate) => {
  const req = (chain) => (isCreate ? chain : chain.optional());
  return [
    req(body('title').trim().notEmpty().withMessage('Title is required')).isLength({ max: 150 }).withMessage('Title is too long'),
    req(body('author').trim().notEmpty().withMessage('Author is required')),
    req(body('branch').isIn(BRANCHES).withMessage(`Branch must be one of ${BRANCHES.join(', ')}`)),
    req(body('semester').isInt({ min: 1, max: 8 }).withMessage('Semester must be between 1 and 8')).toInt(),
    req(body('condition').isIn(CONDITIONS).withMessage(`Condition must be one of ${CONDITIONS.join(', ')}`)),
    req(body('listingType').isIn(LISTING_TYPES).withMessage('Listing type must be sell or exchange')),
    body('price').if(body('listingType').equals('sell')).isFloat({ min: 0 }).withMessage('Enter a valid price').toFloat(),
    body('exchangeFor').if(body('listingType').equals('exchange')).trim().notEmpty().withMessage('Tell us what you want in exchange'),
    body('imageUrl').optional({ values: 'falsy' }).isURL().withMessage('Image must be a valid URL'),
  ];
};
exports.createBook = bookFields(true);
exports.updateBook = bookFields(false);

exports.bookStatus = [body('status').isIn(['available', 'sold']).withMessage('Status must be available or sold')];

exports.createRequest = [
  body('bookId').isMongoId().withMessage('A valid bookId is required'),
  body('message').optional().isLength({ max: 500 }).withMessage('Message can be at most 500 characters'),
];

exports.wishlist = [
  body('wantedTitle').trim().isLength({ min: 2, max: 100 }).withMessage('Keyword must be 2-100 characters'),
  body('branch').optional({ values: 'falsy' }).isIn(BRANCHES).withMessage('Invalid branch'),
  body('semester').optional({ values: 'falsy' }).isInt({ min: 1, max: 8 }).withMessage('Invalid semester').toInt(),
];

exports.bookQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice must be a number'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice must be a number'),
];
