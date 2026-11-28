// Escapes user input before it is placed inside a RegExp (prevents regex injection / ReDoS).
module.exports = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
