export const BRANCHES = ['CSE', 'ECE', 'ME', 'CE', 'EE', 'IT'];
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
export const CONDITIONS = ['New', 'Good', 'Fair', 'Poor'];
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'priceAsc', label: 'Price: low to high' },
  { value: 'priceDesc', label: 'Price: high to low' },
  { value: 'oldest', label: 'Oldest first' },
];
export const timeAgo = (d) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d)) / 1000));
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [name, secs] of units) if (s >= secs) { const n = Math.floor(s / secs); return `${n} ${name}${n > 1 ? 's' : ''} ago`; }
  return 'just now';
};
export const initials = (name = '') => name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const BRANCH_COLORS = { CSE: '#1d3a6b', ECE: '#0e6b5e', ME: '#8c2b2b', CE: '#a06a14', EE: '#4b3b8f', IT: '#3c5a3a' };
export const BRANCH_NAMES = { CSE: 'Computer Science', ECE: 'Electronics and Communication', ME: 'Mechanical', CE: 'Civil', EE: 'Electrical', IT: 'Information Technology' };
