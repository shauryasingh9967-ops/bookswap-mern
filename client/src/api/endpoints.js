import { api } from './http';

export const authApi = {
  register: (body) => api('/auth/register', { method: 'POST', body, auth: false }),
  login: (body) => api('/auth/login', { method: 'POST', body, auth: false }),
  logout: () => api('/auth/logout', { method: 'POST', auth: false }),
  updateMe: (body) => api('/auth/me', { method: 'PUT', body }),
};

export const booksApi = {
  list: (params) => api('/books', { params, auth: false }),
  forMe: (params) => api('/books/for-me', { params }),
  mine: () => api('/books/mine'),
  get: (id) => api(`/books/${id}`, { auth: false }),
  create: (body) => api('/books', { method: 'POST', body }),
  update: (id, body) => api(`/books/${id}`, { method: 'PUT', body }),
  setStatus: (id, status) => api(`/books/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => api(`/books/${id}`, { method: 'DELETE' }),
  myStats: () => api('/books/stats/mine'),
  publicStats: () => api('/books/stats/public', { auth: false }),
  priceByBranch: () => api('/books/stats/price-by-branch', { auth: false }),
};

export const requestsApi = {
  create: (bookId, message) => api('/requests', { method: 'POST', body: { bookId, message } }),
  incoming: () => api('/requests/incoming'),
  sent: () => api('/requests/sent'),
  accept: (id) => api(`/requests/${id}/accept`, { method: 'PATCH' }),
  reject: (id) => api(`/requests/${id}/reject`, { method: 'PATCH' }),
  cancel: (id) => api(`/requests/${id}/cancel`, { method: 'PATCH' }),
};

export const wishlistApi = {
  list: () => api('/wishlist'),
  add: (body) => api('/wishlist', { method: 'POST', body }),
  remove: (id) => api(`/wishlist/${id}`, { method: 'DELETE' }),
};

export const alertsApi = {
  list: () => api('/alerts'),
  read: (id) => api(`/alerts/${id}/read`, { method: 'PATCH' }),
  readAll: () => api('/alerts/read-all', { method: 'PATCH' }),
};

export const adminApi = {
  stats: () => api('/admin/stats'),
  users: (search) => api('/admin/users', { params: { search } }),
  setBlocked: (id, isBlocked) => api(`/admin/users/${id}/block`, { method: 'PATCH', body: { isBlocked } }),
  books: () => api('/admin/books'),
  deleteBook: (id) => api(`/admin/books/${id}`, { method: 'DELETE' }),
};
