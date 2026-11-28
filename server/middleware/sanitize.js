// Strips MongoDB operators ("$gt") and dotted keys from user input to block NoSQL injection.
// Written by hand because Express 5 makes req.query read-only, which breaks older sanitizer packages.
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).filter(([k]) => !k.startsWith('$') && !k.includes('.')).map(([k, v]) => [k, clean(v)])
    );
  }
  return value;
};

module.exports = (req, _res, next) => {
  if (req.body) req.body = clean(req.body);
  if (req.params) req.params = clean(req.params);
  Object.defineProperty(req, 'query', { value: clean(req.query), writable: true, configurable: true });
  next();
};
