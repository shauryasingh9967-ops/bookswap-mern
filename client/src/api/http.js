// Fetch wrapper: adds the access token, sends cookies, and transparently refreshes an expired session.
const BASE = (import.meta.env.VITE_API_URL || '') + '/api';

let accessToken = null;           // kept in memory only (never localStorage) to limit XSS exposure
let refreshing = null;            // single shared refresh promise so parallel 401s trigger one refresh
let onSessionExpired = () => {};

export const setAccessToken = (t) => { accessToken = t; };
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

export class ApiError extends Error {
  constructor(message, status, errors) { super(message); this.status = status; this.errors = errors; }
}

const buildQuery = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) q.set(k, v); });
  const s = q.toString();
  return s ? `?${s}` : '';
};

const rawRequest = async (path, { method = 'GET', body, params, auth = true } = {}) => {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${BASE}${path}${buildQuery(params)}`, {
    method, headers, credentials: 'include', body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
};

// Asks the server for a new access token using the httpOnly refresh cookie.
export const refreshSession = () => {
  if (!refreshing) {
    refreshing = rawRequest('/auth/refresh', { method: 'POST', auth: false })
      .then(({ res, data }) => {
        if (!res.ok) throw new ApiError(data.message || 'Session expired', res.status);
        accessToken = data.accessToken;
        return data;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
};

export const api = async (path, options = {}) => {
  let { res, data } = await rawRequest(path, options);
  // Access token expired -> refresh once and retry the original request.
  if (res.status === 401 && options.auth !== false && !path.startsWith('/auth/')) {
    try {
      await refreshSession();
      ({ res, data } = await rawRequest(path, options));
    } catch (_) {
      accessToken = null;
      onSessionExpired();
      throw new ApiError('Your session expired. Please log in again.', 401);
    }
  }
  if (!res.ok) throw new ApiError(data.message || 'Something went wrong', res.status, data.errors);
  return data;
};
