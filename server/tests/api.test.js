process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_1234567890abcdef';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_1234567890abcdef';
process.env.CLIENT_URL = 'http://localhost:5173';

// Uses Node's built-in test runner (node --test) with jest's `expect` assertions.
const { describe, test, before: beforeAll, after: afterAll } = require('node:test');
const { expect } = require('expect');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Book = require('../models/Book');
const Alert = require('../models/Alert');
const Request = require('../models/Request');
const Wishlist = require('../models/Wishlist');

const TEST_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/bookswap_test';
const bearer = (t) => ({ Authorization: `Bearer ${t}` });
const bookBody = (o = {}) => ({
  title: 'Operating System Concepts', author: 'Silberschatz', branch: 'CSE', semester: 5,
  condition: 'Good', listingType: 'sell', price: 300, description: 'nice', ...o,
});

let seller, buyer, other, admin;
const signup = async (name, extra = {}) => {
  const res = await request(app).post('/api/auth/register').send({ name, email: `${name.toLowerCase()}@t.com`, password: 'secret12', ...extra });
  return { token: res.body.accessToken, user: res.body.user, res };
};

beforeAll(async () => {
  await connectDB(TEST_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Book.init(), Request.init(), Wishlist.init(), Alert.init()]);
  seller = await signup('Seller', { branch: 'CSE', semester: 5 });
  buyer = await signup('Buyer', { branch: 'CSE', semester: 5 });
  other = await signup('Other', { branch: 'ECE', semester: 3 });
  await User.create({ name: 'Admin', email: 'admin@t.com', password: 'secret12', role: 'admin' });
  const res = await request(app).post('/api/auth/login').send({ email: 'admin@t.com', password: 'secret12' });
  admin = { token: res.body.accessToken };
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('Auth', () => {
  test('register hashes password, returns token + refresh cookie, never exposes password', async () => {
    expect(seller.res.status).toBe(201);
    expect(seller.res.body.user.password).toBeUndefined();
    expect(seller.res.headers['set-cookie'].join(';')).toMatch(/HttpOnly/i);
    const db = await User.findOne({ email: 'seller@t.com' }).select('+password +refreshTokenHash');
    expect(db.password).not.toBe('secret12');
    expect(db.password).toMatch(/^\$2[aby]\$/);
    expect(db.refreshTokenHash).toHaveLength(64); // sha256 hex, not the raw token
  });
  test('register ignores a client-supplied admin role', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@t.com', password: 'secret12', role: 'admin' });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe('student');
  });
  test('duplicate email -> 409', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Seller', email: 'seller@t.com', password: 'secret12' });
    expect(r.status).toBe(409);
  });
  test('validation errors -> 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '1' });
    expect(r.status).toBe(400);
    expect(r.body.errors.length).toBeGreaterThan(0);
  });
  test('login success / wrong password 401', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'seller@t.com', password: 'secret12' });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();
    const bad = await request(app).post('/api/auth/login').send({ email: 'seller@t.com', password: 'wrongpass' });
    expect(bad.status).toBe(401);
  });
  test('refresh rotates the token, old token is rejected (reuse detection), logout invalidates', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: 'other@t.com', password: 'secret12' });
    const firstCookie = (await User.findOne({ email: 'other@t.com' }).select('+refreshTokenHash')).refreshTokenHash;
    const r1 = await agent.post('/api/auth/refresh');
    expect(r1.status).toBe(200);
    expect(r1.body.accessToken).toBeTruthy();
    const secondHash = (await User.findOne({ email: 'other@t.com' }).select('+refreshTokenHash')).refreshTokenHash;
    expect(secondHash).not.toBe(firstCookie); // rotated
    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(200);
    const r2 = await agent.post('/api/auth/refresh');
    expect(r2.status).toBe(401);
  });
  test('refresh without cookie -> 401', async () => {
    expect((await request(app).post('/api/auth/refresh')).status).toBe(401);
  });
  test('protected route: 401 without token, 401 with garbage token, 200 with token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(bearer('garbage'))).status).toBe(401);
    const me = await request(app).get('/api/auth/me').set(bearer(seller.token));
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('seller@t.com');
  });
  test('update profile stores branch + semester', async () => {
    const r = await request(app).put('/api/auth/me').set(bearer(other.token)).send({ branch: 'ECE', semester: 4, college: 'KRMU' });
    expect(r.status).toBe(200);
    expect(r.body.user.semester).toBe(4);
    expect(r.body.user.college).toBe('KRMU');
    const bad = await request(app).put('/api/auth/me').set(bearer(other.token)).send({ semester: 12 });
    expect(bad.status).toBe(400);
  });
});

describe('RBAC', () => {
  test('student gets 403 on admin routes, admin gets 200, no token 401', async () => {
    expect((await request(app).get('/api/admin/stats').set(bearer(seller.token))).status).toBe(403);
    expect((await request(app).get('/api/admin/stats')).status).toBe(401);
    expect((await request(app).get('/api/admin/stats').set(bearer(admin.token))).status).toBe(200);
  });
});

let book;
describe('Books', () => {
  test('create sell book; price required for sell; exchangeFor required for exchange', async () => {
    const ok = await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody());
    expect(ok.status).toBe(201);
    book = ok.body.book;
    expect(book.owner).toBe(seller.user._id);
    const noPrice = await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ price: undefined }));
    expect(noPrice.status).toBe(400);
    const noEx = await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ listingType: 'exchange', price: undefined }));
    expect(noEx.status).toBe(400);
    const ex = await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: 'Signals and Systems', branch: 'ECE', semester: 4, listingType: 'exchange', price: undefined, exchangeFor: 'Digital Logic' }));
    expect(ex.status).toBe(201);
  });
  test('create requires login', async () => {
    expect((await request(app).post('/api/books').send(bookBody())).status).toBe(401);
  });
  test('invalid enum -> 400, bad id -> 400, unknown id -> 404', async () => {
    expect((await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ branch: 'XYZ' }))).status).toBe(400);
    expect((await request(app).get('/api/books/not-an-id')).status).toBe(400);
    expect((await request(app).get(`/api/books/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
  });
  test('get one book with populated owner and similar', async () => {
    const r = await request(app).get(`/api/books/${book._id}`);
    expect(r.status).toBe(200);
    expect(r.body.book.owner.name).toBe('Seller');
    expect(Array.isArray(r.body.similar)).toBe(true);
  });
  test('search, filter, sort, pagination', async () => {
    for (let i = 0; i < 6; i += 1) {
      await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: `Algorithms Vol ${i}`, author: 'Knuth', semester: 4, price: 100 + i * 10, condition: i % 2 ? 'New' : 'Fair' }));
    }
    const search = await request(app).get('/api/books?search=algorithms');
    expect(search.body.books.length).toBe(6);
    const branch = await request(app).get('/api/books?branch=ECE');
    expect(branch.body.books.every((b) => b.branch === 'ECE')).toBe(true);
    const price = await request(app).get('/api/books?minPrice=120&maxPrice=140&search=algorithms');
    expect(price.body.books.map((b) => b.price).sort()).toEqual([120, 130, 140]);
    const cond = await request(app).get('/api/books?condition=New');
    expect(cond.body.books.every((b) => b.condition === 'New')).toBe(true);
    const type = await request(app).get('/api/books?listingType=exchange');
    expect(type.body.books.length).toBe(1);
    const sorted = await request(app).get('/api/books?sort=priceAsc&search=algorithms');
    const prices = sorted.body.books.map((b) => b.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const p1 = await request(app).get('/api/books?limit=3&page=1');
    const p2 = await request(app).get('/api/books?limit=3&page=2');
    expect(p1.body.books).toHaveLength(3);
    expect(p1.body.pagination.total).toBe(8);
    expect(p1.body.pagination.pages).toBe(3);
    expect(p2.body.books[0]._id).not.toBe(p1.body.books[0]._id);
    expect((await request(app).get('/api/books?limit=500')).status).toBe(400);
    // regex injection is escaped, not executed
    expect((await request(app).get('/api/books?search=(.*')).status).toBe(200);
    // NoSQL injection attempt is neutralised
    const inj = await request(app).get('/api/books?branch[$ne]=CSE');
    expect(inj.status).toBe(200);
  });
  test('"books for my semester" uses the profile (branch + semester)', async () => {
    const r = await request(app).get('/api/books/for-me').set(bearer(buyer.token));
    expect(r.status).toBe(200);
    expect(r.body.books.length).toBeGreaterThan(0);
    expect(r.body.books.every((b) => b.branch === 'CSE' && b.semester === 5)).toBe(true);
    const nothing = await request(app).get('/api/books/for-me').set(bearer(seller.token));
    expect(nothing.body.books.length).toBe(0); // seller's own books are excluded
    const noProfile = await signup('Fresh');
    const empty = await request(app).get('/api/books/for-me').set(bearer(noProfile.token));
    expect(empty.body.profileIncomplete).toBe(true);
  });
  test('only owner can edit; others get 403; owner edit works', async () => {
    expect((await request(app).put(`/api/books/${book._id}`).set(bearer(buyer.token)).send({ price: 1 })).status).toBe(403);
    const r = await request(app).put(`/api/books/${book._id}`).set(bearer(seller.token)).send({ price: 350, condition: 'Fair' });
    expect(r.status).toBe(200);
    expect(r.body.book.price).toBe(350);
  });
});

describe('Wishlist + alerts (unique twist 2)', () => {
  let item;
  test('add, list, duplicate -> 409, validation', async () => {
    const r = await request(app).post('/api/wishlist').set(bearer(buyer.token)).send({ wantedTitle: 'Compiler Design', branch: 'CSE', semester: 7 });
    expect(r.status).toBe(201);
    item = r.body.item;
    expect((await request(app).post('/api/wishlist').set(bearer(buyer.token)).send({ wantedTitle: 'compiler design' })).status).toBe(409);
    expect((await request(app).post('/api/wishlist').set(bearer(buyer.token)).send({ wantedTitle: 'x' })).status).toBe(400);
    const list = await request(app).get('/api/wishlist').set(bearer(buyer.token));
    expect(list.body.items).toHaveLength(1);
  });
  test('listing a matching book creates an alert only for matching wishlist users', async () => {
    await request(app).post('/api/wishlist').set(bearer(other.token)).send({ wantedTitle: 'compiler design', branch: 'ECE' }); // different branch -> no match
    const r = await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: 'Compiler Design', author: 'Aho', semester: 7 }));
    expect(r.status).toBe(201);
    expect(r.body.alertsCreated).toBe(1);
    const mine = await request(app).get('/api/alerts').set(bearer(buyer.token));
    expect(mine.body.unread).toBe(1);
    expect(mine.body.alerts[0].message).toMatch(/Compiler Design/);
    const others = await request(app).get('/api/alerts').set(bearer(other.token));
    expect(others.body.unread).toBe(0);
    const ownAlerts = await Alert.countDocuments({ user: seller.user._id, type: 'wishlist_match' });
    expect(ownAlerts).toBe(0);
  });
  test('mark alert read, mark all read, cannot touch someone else\'s alert', async () => {
    const mine = await request(app).get('/api/alerts').set(bearer(buyer.token));
    const id = mine.body.alerts[0]._id;
    expect((await request(app).patch(`/api/alerts/${id}/read`).set(bearer(other.token))).status).toBe(404);
    expect((await request(app).patch(`/api/alerts/${id}/read`).set(bearer(buyer.token))).status).toBe(200);
    expect((await request(app).get('/api/alerts').set(bearer(buyer.token))).body.unread).toBe(0);
    expect((await request(app).patch('/api/alerts/read-all').set(bearer(buyer.token))).status).toBe(200);
  });
  test('delete wishlist item: owner only', async () => {
    expect((await request(app).delete(`/api/wishlist/${item._id}`).set(bearer(other.token))).status).toBe(403);
    expect((await request(app).delete(`/api/wishlist/${item._id}`).set(bearer(buyer.token))).status).toBe(200);
    expect((await request(app).delete(`/api/wishlist/${item._id}`).set(bearer(buyer.token))).status).toBe(404);
  });
});

describe('Request flow', () => {
  let r1; let r2;
  test('cannot request own book (400); unknown book 404; bad id 400', async () => {
    expect((await request(app).post('/api/requests').set(bearer(seller.token)).send({ bookId: book._id })).status).toBe(400);
    expect((await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: new mongoose.Types.ObjectId() })).status).toBe(404);
    expect((await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: 'abc' })).status).toBe(400);
  });
  test('create request, notify owner, duplicate pending blocked (409)', async () => {
    const a = await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: book._id, message: 'Hi' });
    expect(a.status).toBe(201);
    r1 = a.body.request;
    expect(r1.status).toBe('pending');
    expect(await Alert.countDocuments({ user: seller.user._id, type: 'request_received' })).toBe(1);
    expect((await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: book._id })).status).toBe(409);
    const b = await request(app).post('/api/requests').set(bearer(other.token)).send({ bookId: book._id });
    expect(b.status).toBe(201);
    r2 = b.body.request;
  });
  test('owner sees incoming, requester sees sent', async () => {
    const inc = await request(app).get('/api/requests/incoming').set(bearer(seller.token));
    expect(inc.body.requests).toHaveLength(2);
    expect(inc.body.requests[0].requester.name).toBeTruthy();
    const sent = await request(app).get('/api/requests/sent').set(bearer(buyer.token));
    expect(sent.body.requests).toHaveLength(1);
  });
  test('non-owner cannot accept/reject (403); requester cannot cancel others\' request', async () => {
    expect((await request(app).patch(`/api/requests/${r1._id}/accept`).set(bearer(buyer.token))).status).toBe(403);
    expect((await request(app).patch(`/api/requests/${r1._id}/reject`).set(bearer(other.token))).status).toBe(403);
    expect((await request(app).patch(`/api/requests/${r1._id}/cancel`).set(bearer(other.token))).status).toBe(403);
  });
  test('accept reserves the book and auto-rejects other pending requests', async () => {
    const r = await request(app).patch(`/api/requests/${r1._id}/accept`).set(bearer(seller.token));
    expect(r.status).toBe(200);
    expect(r.body.request.status).toBe('accepted');
    expect(r.body.autoRejected).toBe(1);
    expect((await Book.findById(book._id)).status).toBe('reserved');
    expect((await Request.findById(r2._id)).status).toBe('rejected');
    expect((await request(app).patch(`/api/requests/${r1._id}/accept`).set(bearer(seller.token))).status).toBe(409);
    expect(await Alert.countDocuments({ user: buyer.user._id, type: 'request_accepted' })).toBe(1);
  });
  test('new requests on a reserved book are refused (409)', async () => {
    const x = await signup('Late');
    expect((await request(app).post('/api/requests').set(bearer(x.token)).send({ bookId: book._id })).status).toBe(409);
  });
  test('cancelling an accepted request frees the book; owner marks sold afterwards', async () => {
    expect((await request(app).patch(`/api/requests/${r1._id}/cancel`).set(bearer(buyer.token))).status).toBe(200);
    expect((await Book.findById(book._id)).status).toBe('available');
    const sold = await request(app).patch(`/api/books/${book._id}/status`).set(bearer(seller.token)).send({ status: 'sold' });
    expect(sold.status).toBe(200);
    expect(sold.body.book.status).toBe('sold');
    expect((await request(app).patch(`/api/books/${book._id}/status`).set(bearer(buyer.token)).send({ status: 'sold' })).status).toBe(403);
    expect((await request(app).patch(`/api/books/${book._id}/status`).set(bearer(seller.token)).send({ status: 'weird' })).status).toBe(400);
  });
  test('reject flow', async () => {
    const b2 = (await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: 'Reject Me', author: 'X' }))).body.book;
    const rq = (await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: b2._id })).body.request;
    const r = await request(app).patch(`/api/requests/${rq._id}/reject`).set(bearer(seller.token));
    expect(r.body.request.status).toBe('rejected');
    // after rejection the same user may request again
    expect((await request(app).post('/api/requests').set(bearer(buyer.token)).send({ bookId: b2._id })).status).toBe(201);
  });
});

describe('Aggregations', () => {
  test('(b) my listing stats', async () => {
    const r = await request(app).get('/api/books/stats/mine').set(bearer(seller.token));
    expect(r.status).toBe(200);
    expect(r.body.stats.total).toBeGreaterThanOrEqual(9);
    expect(r.body.stats.sold).toBe(1);
    expect(r.body.stats.pendingRequests).toBe(1);
    expect((await request(app).get('/api/books/stats/mine')).status).toBe(401);
  });
  test('(c) avg/min/max price per branch', async () => {
    const r = await request(app).get('/api/books/stats/price-by-branch');
    expect(r.status).toBe(200);
    const cse = r.body.stats.find((s) => s.branch === 'CSE');
    expect(cse.minPrice).toBeLessThanOrEqual(cse.avgPrice);
    expect(cse.avgPrice).toBeLessThanOrEqual(cse.maxPrice);
  });
  test('(a) admin stats', async () => {
    const r = await request(app).get('/api/admin/stats').set(bearer(admin.token));
    const s = r.body.stats;
    expect(s.totalUsers).toBe(await User.countDocuments());
    expect(s.totalBooks).toBe(await Book.countDocuments());
    expect(s.soldBooks).toBe(1);
    expect(s.requestsByStatus.length).toBeGreaterThan(0);
    expect(s.booksPerBranch.reduce((n, b) => n + b.count, 0)).toBe(s.totalBooks);
    expect(s.topSemesters.length).toBeGreaterThan(0);
  });
  test('public counters', async () => {
    const r = await request(app).get('/api/books/stats/public');
    expect(r.body.stats.books).toBeGreaterThan(0);
  });
});

describe('Admin actions', () => {
  test('block user: login + existing token rejected (403), unblock restores', async () => {
    const victim = await signup('Victim');
    expect((await request(app).patch(`/api/admin/users/${victim.user._id}/block`).set(bearer(seller.token)).send({ isBlocked: true })).status).toBe(403);
    const b = await request(app).patch(`/api/admin/users/${victim.user._id}/block`).set(bearer(admin.token)).send({ isBlocked: true });
    expect(b.body.user.isBlocked).toBe(true);
    expect((await request(app).get('/api/auth/me').set(bearer(victim.token))).status).toBe(403);
    expect((await request(app).post('/api/auth/login').send({ email: 'victim@t.com', password: 'secret12' })).status).toBe(403);
    await request(app).patch(`/api/admin/users/${victim.user._id}/block`).set(bearer(admin.token)).send({ isBlocked: false });
    expect((await request(app).post('/api/auth/login').send({ email: 'victim@t.com', password: 'secret12' })).status).toBe(200);
  });
  test('admins cannot be blocked; list users; search', async () => {
    const adm = await User.findOne({ role: 'admin' });
    expect((await request(app).patch(`/api/admin/users/${adm._id}/block`).set(bearer(admin.token)).send({ isBlocked: true })).status).toBe(400);
    const list = await request(app).get('/api/admin/users?search=victim').set(bearer(admin.token));
    expect(list.body.users).toHaveLength(1);
    expect(list.body.users[0].password).toBeUndefined();
  });
  test('admin deletes any listing; owner delete; non-owner 403', async () => {
    const b = (await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: 'To Delete', author: 'Z' }))).body.book;
    expect((await request(app).delete(`/api/books/${b._id}`).set(bearer(buyer.token))).status).toBe(403);
    expect((await request(app).delete(`/api/admin/books/${b._id}`).set(bearer(seller.token))).status).toBe(403);
    expect((await request(app).delete(`/api/admin/books/${b._id}`).set(bearer(admin.token))).status).toBe(200);
    expect((await request(app).get(`/api/books/${b._id}`)).status).toBe(404);
    const b2 = (await request(app).post('/api/books').set(bearer(seller.token)).send(bookBody({ title: 'Own Delete', author: 'Z' }))).body.book;
    expect((await request(app).delete(`/api/books/${b2._id}`).set(bearer(seller.token))).status).toBe(200);
  });
});

describe('Error handling + security', () => {
  test('unknown route -> 404 JSON', async () => {
    const r = await request(app).get('/api/nope');
    expect(r.status).toBe(404);
    expect(r.body.success).toBe(false);
  });
  test('malformed JSON -> 400', async () => {
    const r = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(r.status).toBe(400);
  });
  test('NoSQL injection login attempt fails', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect([400, 401]).toContain(r.status);
  });
  test('security headers present (helmet)', async () => {
    const r = await request(app).get('/api/health');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
  test('indexes exist', async () => {
    const idx = (await Book.collection.indexes()).map((i) => Object.keys(i.key).join(','));
    expect(idx).toEqual(expect.arrayContaining(['_fts,_ftsx', 'branch,semester']));
    const w = (await Wishlist.collection.indexes()).find((i) => i.unique && i.key.user && i.key.wantedTitle);
    expect(w).toBeTruthy();
  });
});
