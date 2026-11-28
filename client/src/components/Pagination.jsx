// Numbered pagination with ellipsis (1 ... 4 5 6 ... 12).
const range = (page, pages) => {
  const out = [];
  for (let p = 1; p <= pages; p += 1) if (p === 1 || p === pages || Math.abs(p - page) <= 1) out.push(p);
  return out.reduce((acc, p, i) => { if (i && p - out[i - 1] > 1) acc.push('…'); acc.push(p); return acc; }, []);
};

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">‹ Prev</button>
      {range(page, pages).map((p, i) => (p === '…'
        ? <span key={`e${i}`} className="muted">…</span>
        : <button key={p} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`}>{p}</button>))}
      <button onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">Next ›</button>
    </nav>
  );
}
