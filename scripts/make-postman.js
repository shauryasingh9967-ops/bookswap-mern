// Generates docs/BookSwap.postman_collection.json and docs/BookSwap.postman_environment.json
const fs = require('fs');
const path = require('path');

const test = (lines) => ({ listen: 'test', script: { type: 'text/javascript', exec: lines } });
const status = (code) => `pm.test('Status is ${code}', () => pm.response.to.have.status(${code}));`;
const setVar = (name, expr) => `pm.collectionVariables.set('${name}', ${expr});`;

const req = (name, method, url, { body, auth = true, tests = [], desc, pre } = {}) => ({
  name,
  request: {
    method,
    header: body ? [{ key: 'Content-Type', value: 'application/json' }] : [],
    ...(auth ? {} : { auth: { type: 'noauth' } }),
    url: { raw: `{{baseUrl}}${url}`, host: ['{{baseUrl}}'], path: url.split('?')[0].split('/').filter(Boolean), ...(url.includes('?') ? { query: url.split('?')[1].split('&').map((kv) => { const [key, value] = kv.split('='); return { key, value }; }) } : {}) },
    ...(body ? { body: { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } } } : {}),
    ...(desc ? { description: desc } : {}),
  },
  event: [...(pre ? [{ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } }] : []), test(tests)],
});

const bookBody = { title: 'Operating System Concepts', author: 'Abraham Silberschatz', branch: 'CSE', semester: 5, condition: 'Good', listingType: 'sell', price: 420, description: 'Clean copy, light notes', imageUrl: '' };

const folders = [
  { name: '1. Auth', item: [
    req('Login (admin)', 'POST', '/api/auth/login', { auth: false, body: { email: 'admin@bookswap.com', password: 'Admin@123' },
      tests: [status(200), setVar('adminToken', 'pm.response.json().accessToken')], desc: 'Run `npm run seed` first. Stores the admin token in {{adminToken}}.' }),
    req('Register (student)', 'POST', '/api/auth/register', { auth: false, body: { name: 'Test Student', email: '{{studentEmail}}', password: 'Student@123', branch: 'CSE', semester: 5, college: 'K.R. Mangalam University' },
      tests: [status(201), "pm.test('Returns access token', () => pm.expect(pm.response.json().accessToken).to.be.a('string'));", "pm.test('Password is never returned', () => pm.expect(pm.response.json().user.password).to.be.undefined);", setVar('accessToken', 'pm.response.json().accessToken')],
      pre: ["pm.collectionVariables.set('studentEmail', 'student_' + Date.now() + '@bookswap.com');"],
      desc: 'Creates a student with a unique email on every run. Role is always "student". Sets the httpOnly refresh cookie.' }),
    req('Login (student)', 'POST', '/api/auth/login', { auth: false, body: { email: '{{studentEmail}}', password: 'Student@123' },
      tests: [status(200), setVar('accessToken', 'pm.response.json().accessToken'), setVar('userId', 'pm.response.json().user._id'), "pm.test('Refresh cookie is set', () => pm.expect(pm.response.headers.get('Set-Cookie')).to.include('bs_refresh'));"] }),
    req('Login (wrong password) -> 401', 'POST', '/api/auth/login', { auth: false, body: { email: '{{studentEmail}}', password: 'wrong' }, tests: [status(401)] }),
    req('Refresh token (rotates cookie)', 'POST', '/api/auth/refresh', { auth: false, tests: [status(200), setVar('accessToken', 'pm.response.json().accessToken')], desc: 'Uses the httpOnly cookie that Postman stored at login. Each call issues a NEW refresh token.' }),
    req('Get my profile', 'GET', '/api/auth/me', { tests: [status(200), "pm.test('Has email', () => pm.expect(pm.response.json().user.email).to.be.a('string'));"] }),
    req('Get my profile without token -> 401', 'GET', '/api/auth/me', { auth: false, tests: [status(401)] }),
    req('Update my profile', 'PUT', '/api/auth/me', { body: { name: 'Test Student', branch: 'CSE', semester: 5, college: 'K.R. Mangalam University' }, tests: [status(200)] }),
    req('Logout', 'POST', '/api/auth/logout', { auth: false, tests: [status(200)], desc: 'Invalidates the refresh token on the server and clears the cookie. Log in again afterwards.' }),
  ] },
  { name: '2. Books', item: [
    req('List books (filters + pagination)', 'GET', '/api/books?page=1&limit=12&branch=CSE&semester=5&sort=priceAsc', { auth: false, tests: [status(200), "pm.test('Has pagination', () => pm.expect(pm.response.json().pagination.page).to.eql(1));"] }),
    req('Search books (text)', 'GET', '/api/books?search=algorithms&minPrice=100&maxPrice=800&condition=Good', { auth: false, tests: [status(200)] }),
    req('Books for my semester (twist 1)', 'GET', '/api/books/for-me', { tests: [status(200), "pm.test('Has books array', () => pm.expect(pm.response.json().books).to.be.an('array'));"] }),
    req('Create book', 'POST', '/api/books', { body: bookBody, tests: [status(201), setVar('bookId', 'pm.response.json().book._id'), "pm.test('alertsCreated is a number', () => pm.expect(pm.response.json().alertsCreated).to.be.a('number'));"] }),
    req('Create book (invalid) -> 400', 'POST', '/api/books', { body: { ...bookBody, branch: 'XYZ' }, tests: [status(400)] }),
    req('Create exchange book', 'POST', '/api/books', { body: { title: 'Signals and Systems', author: 'Alan Oppenheim', branch: 'ECE', semester: 4, condition: 'Fair', listingType: 'exchange', exchangeFor: 'Digital Logic Design' }, tests: [status(201), setVar('exchangeBookId', 'pm.response.json().book._id')] }),
    req('Get one book', 'GET', '/api/books/{{bookId}}', { auth: false, tests: [status(200), "pm.test('Owner populated', () => pm.expect(pm.response.json().book.owner.name).to.be.a('string'));"] }),
    req('My books', 'GET', '/api/books/mine', { tests: [status(200)] }),
    req('Update book', 'PUT', '/api/books/{{bookId}}', { body: { price: 380, condition: 'Fair' }, tests: [status(200), "pm.test('Price updated', () => pm.expect(pm.response.json().book.price).to.eql(380));"] }),
    req('Set status (sold / available)', 'PATCH', '/api/books/{{bookId}}/status', { body: { status: 'available' }, tests: [status(200)] }),
    req('Stats: my listings (aggregation b)', 'GET', '/api/books/stats/mine', { tests: [status(200)] }),
    req('Stats: price by branch (aggregation c)', 'GET', '/api/books/stats/price-by-branch', { auth: false, tests: [status(200)] }),
    req('Stats: public counters', 'GET', '/api/books/stats/public', { auth: false, tests: [status(200)] }),
    req('Delete book (the exchange listing)', 'DELETE', '/api/books/{{exchangeBookId}}', { tests: [status(200)] }),
  ] },
  { name: '3. Requests', item: [
    req('Create a book to request (as admin owner)', 'POST', '/api/books', { body: { ...bookBody, title: 'Request Target Book' }, tests: [status(201), setVar('targetBookId', 'pm.response.json().book._id')], desc: 'Create this with the ADMIN token: set Authorization to {{adminToken}} for this call, then log in as student again.' }),
    req('Send request', 'POST', '/api/requests', { body: { bookId: '{{targetBookId}}', message: 'Hi! Is this still available?' }, tests: [status(201), setVar('requestId', 'pm.response.json().request._id')] }),
    req('Duplicate pending request -> 409', 'POST', '/api/requests', { body: { bookId: '{{targetBookId}}' }, tests: [status(409)] }),
    req('Request own book -> 400', 'POST', '/api/requests', { body: { bookId: '{{bookId}}' }, tests: [status(400)] }),
    req('Sent requests', 'GET', '/api/requests/sent', { tests: [status(200)] }),
    req('Incoming requests (owner)', 'GET', '/api/requests/incoming', { tests: [status(200)] }),
    req('Accept request (owner)', 'PATCH', '/api/requests/{{requestId}}/accept', { tests: [status(200)], desc: 'Use the OWNER token. Reserves the book and auto-rejects other pending requests.' }),
    req('Reject request (owner)', 'PATCH', '/api/requests/{{requestId}}/reject', { tests: [pm_ok()] }),
    req('Cancel request (requester)', 'PATCH', '/api/requests/{{requestId}}/cancel', { tests: [pm_ok()] }),
  ] },
  { name: '4. Wishlist', item: [
    req('Add wishlist item', 'POST', '/api/wishlist', { body: { wantedTitle: 'compiler design', branch: 'CSE', semester: 7 }, tests: [status(201), setVar('wishlistId', 'pm.response.json().item._id')] }),
    req('Add duplicate -> 409', 'POST', '/api/wishlist', { body: { wantedTitle: 'compiler design' }, tests: [status(409)] }),
    req('List wishlist', 'GET', '/api/wishlist', { tests: [status(200)] }),
    req('Delete wishlist item', 'DELETE', '/api/wishlist/{{wishlistId}}', { tests: [status(200)] }),
  ] },
  { name: '5. Alerts', item: [
    req('List alerts (+ unread count)', 'GET', '/api/alerts', { tests: [status(200), "const a = pm.response.json().alerts; if (a.length) pm.collectionVariables.set('alertId', a[0]._id);"] }),
    req('Mark one alert read', 'PATCH', '/api/alerts/{{alertId}}/read', { tests: [pm_ok()] }),
    req('Mark all read', 'PATCH', '/api/alerts/read-all', { tests: [status(200)] }),
  ] },
  { name: '6. Admin (RBAC)', item: [
    req('Admin stats with STUDENT token -> 403', 'GET', '/api/admin/stats', { tests: [status(403)], desc: 'Run with the student token.' }),
    req('Admin stats (aggregation a)', 'GET', '/api/admin/stats', { tests: [status(200), "pm.test('Has totals', () => pm.expect(pm.response.json().stats.totalUsers).to.be.a('number'));"], desc: 'Set Authorization Bearer to {{adminToken}} for the admin requests.' }),
    req('List users', 'GET', '/api/admin/users?search=', { tests: [status(200), setVar('userId', "pm.response.json().users.find(u => u.role === 'student')._id")] }),
    req('Block user', 'PATCH', '/api/admin/users/{{userId}}/block', { body: { isBlocked: true }, tests: [status(200)] }),
    req('Unblock user', 'PATCH', '/api/admin/users/{{userId}}/block', { body: { isBlocked: false }, tests: [status(200)] }),
    req('All listings', 'GET', '/api/admin/books', { tests: [status(200)] }),
    req('Delete any listing', 'DELETE', '/api/admin/books/{{targetBookId}}', { tests: [status(200)] }),
  ] },
  { name: '7. Errors', item: [
    req('Unknown route -> 404', 'GET', '/api/does-not-exist', { auth: false, tests: [status(404)] }),
    req('Invalid ObjectId -> 400', 'GET', '/api/books/not-an-id', { auth: false, tests: [status(400)] }),
    req('Health check', 'GET', '/api/health', { auth: false, tests: [status(200)] }),
  ] },
];

// helper: assert the response is a 4xx/2xx JSON with a success flag (flow-dependent calls)
function pm_ok() { return "pm.test('Responds with JSON and a success flag', () => pm.expect(pm.response.json()).to.have.property('success'));"; }

// Folder 6 admin requests (except the 403 check) use the admin token.
folders[5].item.forEach((it, i) => { if (i > 0) it.request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{adminToken}}', type: 'string' }] }; });
folders[2].item[0].request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{adminToken}}', type: 'string' }] };
folders[2].item[6].request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{adminToken}}', type: 'string' }] };
folders[2].item[7].request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{adminToken}}', type: 'string' }] };

const vars = ['exchangeBookId', 'accessToken', 'adminToken', 'userId', 'bookId', 'targetBookId', 'requestId', 'wishlistId', 'alertId'];
const collection = {
  info: { name: 'BookSwap API', description: 'Complete Postman collection for the BookSwap MERN capstone. Run folders in order: Auth -> Books -> Requests -> Wishlist -> Alerts -> Admin -> Errors. Run `npm run seed` first so the admin account exists.', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] },
  variable: [{ key: 'baseUrl', value: 'http://localhost:5000' }, { key: 'studentEmail', value: 'postman.student@bookswap.com' }, ...vars.map((k) => ({ key: k, value: '' }))],
  item: folders,
};
const environment = {
  name: 'BookSwap Local', _postman_variable_scope: 'environment',
  values: [{ key: 'baseUrl', value: 'http://localhost:5000', enabled: true }],
};
fs.writeFileSync(path.join(__dirname, '../docs/BookSwap.postman_collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(__dirname, '../docs/BookSwap.postman_environment.json'), JSON.stringify(environment, null, 2));
console.log('Postman files written. Requests:', folders.reduce((n, f) => n + f.item.length, 0));
