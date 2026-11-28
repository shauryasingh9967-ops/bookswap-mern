# BookSwap - Second-Hand Textbook Exchange

A full-stack **MERN capstone**: seniors sell or exchange old textbooks, juniors find the books for their **branch and semester** at a low cost. Premium glassmorphism UI with dark/light mode, JWT access + refresh authentication, role-based admin panel, MongoDB aggregations and smart wishlist alerts.

![Home](docs/screenshots/home.png)

## Features
- **Auth**: register, login, logout, refresh; bcrypt hashing; JWT access token (15 min) + refresh token (7 days, httpOnly cookie, rotated on refresh, invalidated on logout)
- **Books**: list (sell or exchange), edit, delete, mark sold; branch, semester, condition, price
- **Browse**: text search (debounced), filter by branch / semester / condition / type / price range, sorting, server-side pagination
- **Requests**: send, accept, reject, cancel; accepting reserves the book and auto-rejects the other pending requests
- **Wishlist + Alerts (twist 2)**: new listings create alerts for matching wishlist users; notification bell with unread count
- **Books for my semester (twist 1)**: personalised home section built from the profile's branch + semester
- **Admin (RBAC)**: stats dashboard (aggregations + charts), block/unblock users, delete any listing
- **Security**: helmet, rate limiting, express-validator, NoSQL-injection sanitiser, CORS from env
- **UI**: dark/light theme, skeleton loaders, toasts, confirm dialogs, page transitions, responsive mobile-first layout, accessible focus states

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | React 19 (Vite), react-router-dom, Fetch API (no axios), Context API, framer-motion, plain CSS |
| Backend | Node.js, Express 5, Mongoose, bcrypt, jsonwebtoken, cookie-parser, cors, helmet, express-rate-limit, express-validator |
| Database | MongoDB |
| Testing | Node test runner + supertest (41 API tests), Postman/newman (49 requests, 59 assertions) |

## Folder structure
```
BookSwap/
├── package.json            # root scripts (dev, seed, test, build)
├── scripts/                # setup.js (post-install) and make-postman.js
├── docs/                   # Postman collection + environment, ER diagram, screenshots
├── server/
│   ├── server.js  app.js
│   ├── config/             # db.js, constants.js
│   ├── models/             # User, Book, Request, Wishlist, Alert
│   ├── controllers/        # auth, book, request, wishlist, alert, admin, alertService
│   ├── routes/index.js
│   ├── middleware/         # auth (protect, restrictTo), validators, validate, sanitize, rateLimiters, errorHandler
│   ├── utils/              # AppError, asyncHandler, tokens, escapeRegex, seed.js
│   └── tests/api.test.js
└── client/
    └── src/
        ├── api/            # http.js (fetch wrapper + auto refresh), endpoints.js
        ├── context/        # Auth, Theme, Toast, Wishlist, Alert
        ├── hooks/          # useDebounce, useCountUp, useAsync
        ├── components/     # Navbar, BookCard, Modal, ConfirmDialog, Pagination, RouteGuards, Charts ...
        ├── pages/          # Home, Browse, BookDetail, Auth, Dashboard, SellBook, Profile, Admin, NotFound
        └── styles/index.css
```

## Setup
Requirements: **Node.js 20+** and a running **MongoDB** (local `mongod` or a free Atlas cluster).

```bash
npm install        # installs root + server + client, creates server/.env with random JWT secrets
npm run seed       # fills the database with demo data
npm run dev        # API on http://localhost:5000, app on http://localhost:5173
```
If MongoDB is not on `mongodb://127.0.0.1:27017`, edit `MONGO_URI` in `server/.env` first.

Other scripts: `npm test` (API tests; uses database `bookswap_test`, or `TEST_MONGO_URI`), `npm run build` (production build of the client).

## Environment variables (`server/.env`, see `server/.env.example`)
| Variable | Description | Example |
|---|---|---|
| `PORT` | API port | `5000` |
| `NODE_ENV` | `development` / `production` / `test` | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/bookswap` |
| `JWT_ACCESS_SECRET` | secret for access tokens | 32+ random chars |
| `JWT_REFRESH_SECRET` | secret for refresh tokens (different!) | 32+ random chars |
| `ACCESS_TOKEN_TTL` | access token lifetime | `15m` |
| `REFRESH_TOKEN_TTL` | refresh token lifetime | `7d` |
| `CLIENT_URL` | allowed CORS origin(s), comma separated | `http://localhost:5173` |
| `COOKIE_SAMESITE` | `lax` locally, `none` for cross-site production | `lax` |

Client (`client/.env`, optional): `VITE_API_URL` - empty in development (Vite proxies `/api`), the API URL in production.

## Seed credentials
| Role | Email | Password |
|---|---|---|
| Admin | `admin@bookswap.com` | `Admin@123` |
| Student | `aarav@bookswap.com` | `Student@123` |
| Students | `diya@`, `rohan@`, `priya@`, `kabir@`, `ananya@bookswap.com` | `Student@123` |

The seed creates 1 admin, 6 students, 37 books (CSE, ECE, ME, CE, EE, IT, semesters 1-8), 9 requests, 7 wishlist items and 6 alerts.

## API documentation
Base URL `http://localhost:5000/api`. Authenticated routes need `Authorization: Bearer <accessToken>`. All responses are JSON with `success: true|false`; errors look like `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.

### Auth
| Method | URL | Auth | Body | Success response |
|---|---|---|---|---|
| POST | `/auth/register` | - | `{ name, email, password, branch?, semester?, college? }` | `201 { accessToken, user }` + refresh cookie |
| POST | `/auth/login` | - | `{ email, password }` | `200 { accessToken, user }` + refresh cookie |
| POST | `/auth/refresh` | refresh cookie | - | `200 { accessToken, user }` (cookie rotated) |
| POST | `/auth/logout` | cookie | - | `200 { message }` (token invalidated) |
| GET | `/auth/me` | Bearer | - | `200 { user }` |
| PUT | `/auth/me` | Bearer | `{ name?, branch?, semester?, college? }` | `200 { user }` |

### Books
| Method | URL | Auth | Description |
|---|---|---|---|
| GET | `/books` | - | List. Query: `search, branch, semester, condition, listingType, minPrice, maxPrice, sort (newest/oldest/priceAsc/priceDesc), page, limit` -> `{ books, pagination: { page, limit, total, pages } }` |
| GET | `/books/for-me` | Bearer | Books matching my profile's branch + semester (twist 1) |
| GET | `/books/mine` | Bearer | My listings |
| GET | `/books/:id` | - | One book (owner populated) + `similar` books |
| POST | `/books` | Bearer | Create. Body `{ title, author, branch, semester, condition, listingType, price (sell) / exchangeFor (exchange), description?, imageUrl? }` -> `201 { book, alertsCreated }` |
| PUT | `/books/:id` | Owner | Update fields |
| PATCH | `/books/:id/status` | Owner | `{ status: 'sold' \| 'available' }` |
| DELETE | `/books/:id` | Owner / admin | Delete |
| GET | `/books/stats/mine` | Bearer | `{ stats: { total, sold, available, reserved, pendingRequests } }` |
| GET | `/books/stats/price-by-branch` | - | `{ stats: [{ branch, avgPrice, minPrice, maxPrice, count }] }` |
| GET | `/books/stats/public` | - | `{ stats: { books, students, swaps } }` |

Sample `GET /books?branch=CSE&limit=2`:
```json
{ "success": true,
  "books": [{ "_id": "...", "title": "Compiler Design", "branch": "CSE", "semester": 7, "price": 410, "status": "available", "owner": { "name": "Aarav Sharma" } }],
  "pagination": { "page": 1, "limit": 2, "total": 12, "pages": 6 } }
```

### Requests
| Method | URL | Auth | Description |
|---|---|---|---|
| POST | `/requests` | Bearer | `{ bookId, message? }` -> `201`. Errors: 400 own book, 409 duplicate pending / book unavailable |
| GET | `/requests/incoming` | Bearer | Requests for my books |
| GET | `/requests/sent` | Bearer | Requests I sent |
| PATCH | `/requests/:id/accept` | Book owner | Reserves book, auto-rejects others -> `{ request, autoRejected }` |
| PATCH | `/requests/:id/reject` | Book owner | Reject |
| PATCH | `/requests/:id/cancel` | Requester | Cancel |

### Wishlist and alerts
| Method | URL | Auth | Description |
|---|---|---|---|
| GET | `/wishlist` | Bearer | My wishlist |
| POST | `/wishlist` | Bearer | `{ wantedTitle, branch?, semester? }`; duplicate -> 409 |
| DELETE | `/wishlist/:id` | Bearer | Remove |
| GET | `/alerts` | Bearer | `{ unread, alerts }` |
| PATCH | `/alerts/:id/read` | Bearer | Mark one read |
| PATCH | `/alerts/read-all` | Bearer | Mark all read |

### Admin (role `admin` only, otherwise 403)
| Method | URL | Description |
|---|---|---|
| GET | `/admin/stats` | `{ totalUsers, totalBooks, soldBooks, requestsByStatus, booksPerBranch, topSemesters }` |
| GET | `/admin/users?search=` | All users |
| PATCH | `/admin/users/:id/block` | `{ isBlocked: true \| false }` |
| GET | `/admin/books` | All listings |
| DELETE | `/admin/books/:id` | Delete any listing |

### Status codes
`200/201` success, `400` validation or bad id, `401` not logged in / bad or expired token, `403` forbidden or blocked, `404` not found, `409` duplicate or conflict, `500` unexpected server error.

## Postman
Import `docs/BookSwap.postman_collection.json` and `docs/BookSwap.postman_environment.json`, run `npm run seed`, then run the folders in order (or press **Run collection**). It covers every endpoint with test scripts, token capture and the refresh-cookie flow. Verified with newman: 49 requests, 59 assertions, 0 failures.

## Database design
See [docs/ER_DIAGRAM.md](docs/ER_DIAGRAM.md) (Mermaid ER diagram + index table).
```mermaid
erDiagram
    USER ||--o{ BOOK : lists
    USER ||--o{ REQUEST : "sends / receives"
    BOOK ||--o{ REQUEST : has
    USER ||--o{ WISHLIST : wants
    USER ||--o{ ALERT : gets
    BOOK ||--o{ ALERT : triggers
```

## Screenshots
| | |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Browse](docs/screenshots/browse.png) |
| ![Book detail](docs/screenshots/detail.png) | ![Dashboard](docs/screenshots/dashboard.png) |
| ![Dark mode](docs/screenshots/browse-dark.png) | ![Admin](docs/screenshots/admin.png) |

(Covers are generated from the book details, so every card looks finished even without a photo. An owner can still add a cover image URL.)

## Deployment and viva
- [DEPLOYMENT.md](DEPLOYMENT.md) - MongoDB Atlas + Render + Vercel/Netlify
- [VIVA_NOTES.md](VIVA_NOTES.md) - plain-language explanation of every concept

## License
MIT, made for educational use.
