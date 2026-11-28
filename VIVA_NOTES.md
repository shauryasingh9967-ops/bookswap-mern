# Viva notes (simple language)

## 1. What is BookSwap?
A MERN web app where seniors **sell or exchange old textbooks** and juniors **find books for their branch and semester**. Users register, list books, send requests, keep a wishlist and get alerts.

## 2. Architecture (MVC)
```
React (client)  --fetch-->  Express routes  -->  Controllers  -->  Mongoose models  -->  MongoDB
                              |                    (logic)           (schema + rules)
                          Middleware (auth, validation, errors)
```
- **Model** = shape + validation of data (`server/models`).
- **Controller** = business logic (`server/controllers`).
- **Routes** = URL -> controller mapping (`server/routes/index.js`).
- **Middleware** = code that runs before controllers: `protect` (login check), `restrictTo` (role check), `validate`, `sanitize`, `errorHandler`.
- **Config/utils** = DB connection, `AppError`, `asyncHandler`, token helpers, seed script.
- Frontend: pages call the API through one **fetch wrapper**; **Context API** holds global state (Auth, Theme, Toast, Wishlist, Alerts).

## 3. Authentication: access + refresh token
1. **Register/Login**: password is hashed with **bcrypt** (never stored as plain text). Server returns an **access token** (JWT, 15 minutes) in the JSON body and sets a **refresh token** (JWT, 7 days) in an **httpOnly cookie**.
2. The frontend keeps the access token **in memory** and sends `Authorization: Bearer <token>` on each request.
3. When the access token expires the API replies `401`. The fetch wrapper automatically calls `POST /api/auth/refresh`; the browser sends the cookie; the server checks it and returns a new access token. Then the original request is retried. The user never notices.
4. **Rotation**: every refresh issues a *new* refresh token and the old one stops working. Only a **SHA-256 hash** of the refresh token is stored in the DB. If an old token is used again (possible theft) the server rejects it and wipes the session.
5. **Logout** deletes the stored hash and clears the cookie, so the refresh token is dead even if someone copied it.
- *Why httpOnly cookie?* JavaScript cannot read it, so an XSS attack cannot steal the long-lived token.
- *Why not localStorage?* Any injected script could read it.

## 4. RBAC (role based access control)
Two roles: `student` and `admin`. `protect` finds the user from the token. `restrictTo('admin')` checks `req.user.role`; otherwise **403 Forbidden**. All `/api/admin/*` routes use both. Register **ignores** any `role` the client sends, so nobody can make themselves admin. Frontend has `ProtectedRoute` and `AdminRoute`, but the **real security is on the server**.
- 401 = not logged in / bad token. 403 = logged in but not allowed.

## 5. Relationships and populate
`Book.owner -> User`, `Request.book/requester/owner -> ...`, `Alert.user/book`, `Wishlist.user`. `populate()` replaces the stored id with the real document (e.g. the book detail page shows the owner's name).

## 6. Indexes (and why)
- **Text index** on `title + author` for search.
- **Compound index** `branch + semester` - makes "Books for my semester" fast.
- **Unique index** `wishlist(user, wantedTitle)` - no duplicates.
- **Partial unique index** on requests `(book, requester)` where `status = pending` - the *database itself* blocks duplicate pending requests, even if two clicks arrive together.
- `email` unique.

## 7. Aggregation pipelines
1. **Admin stats** (`GET /api/admin/stats`): `$facet` runs several pipelines at once: totals (`$group` + `$cond` for sold), books per branch (`$group` + `$sort`), top semesters (`$group` + `$limit`); plus requests by status.
2. **My listing stats** (`GET /api/books/stats/mine`): `$match` my books -> `$group` counts total / sold / available / reserved; pending requests counted separately.
3. **Price by branch** (`GET /api/books/stats/price-by-branch`): `$match` sell listings -> `$group` with `$avg`, `$min`, `$max` -> `$project` + `$round`.

## 8. The unique twists
- **Books for my semester**: `GET /api/books/for-me` reads `branch` and `semester` from the logged-in user's profile and runs `Book.find({ branch, semester, status in [available, reserved], owner != me })`. It is the personalised block on the home page.
- **Wishlist alerts**: when a book is created (`createBook`), `createWishlistAlerts` finds wishlist entries whose keyword appears in the title/author and whose optional branch/semester match, then inserts one `Alert` per user (not the owner, no duplicates). The navbar bell shows the unread count and "mark as read".

## 9. Request flow (state machine)
`pending -> accepted | rejected | cancelled`.
- Owner **accepts**: request = accepted, book = **reserved**, all other pending requests for that book are **auto-rejected**, and everyone is notified with an Alert.
- Requester can **cancel** (cancelling an accepted request frees the book).
- Owner can **mark sold** (closes remaining pending requests).
- Rules: cannot request your own book (400); cannot create a duplicate pending request (409); cannot request a reserved/sold book (409).

## 10. Error handling
`AppError(message, statusCode)` + `asyncHandler` (wraps async controllers so errors go to `next`). One **central error middleware** converts Mongoose `ValidationError` -> 400, duplicate key (11000) -> 409, `CastError` (bad id) -> 400, JWT errors -> 401, unknown route -> 404, everything else -> 500 with a safe message.

## 11. Security extras (be ready to name them)
helmet (HTTP headers), express-rate-limit on login/register, express-validator input checks, custom sanitizer that strips `$` operators (NoSQL injection), regex escaping in search, CORS limited to `CLIENT_URL`, bcrypt, hashed refresh tokens, `select: false` on password fields, blocked users are rejected on every request.

## 12. Likely viva questions
- *What happens when the access token expires?* Wrapper calls `/refresh`, gets a new token, retries.
- *Why store the refresh token hash?* If the DB leaks, attackers still cannot use the tokens.
- *Difference between `find` and `aggregate`?* `find` filters documents; `aggregate` transforms/groups them in stages.
- *Why a partial index?* Uniqueness only for pending requests, so a user can request again after a rejection.
- *Why Context API, not Redux?* The state is small (auth, theme, wishlist, alerts); Context is enough and is the course requirement.
- *How is pagination done?* `skip((page-1)*limit).limit(limit)` + `countDocuments` for total pages.
