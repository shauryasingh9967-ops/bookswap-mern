const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const sanitize = require('./middleware/sanitize');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1); // needed behind Render/Heroku proxies so rate limiting sees the real client IP

// CORS: allowed origins come from the CLIENT_URL env var (comma separated). Cookies need credentials: true.
const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: origins, credentials: true }));
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(sanitize);

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
