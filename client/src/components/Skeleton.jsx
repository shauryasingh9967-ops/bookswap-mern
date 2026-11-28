export function BookCardSkeleton() {
  return (
    <div className="sk-card" aria-hidden="true">
      <div className="skeleton sk-img" />
      <div className="skeleton" style={{ height: 16, width: '85%' }} />
      <div className="skeleton" style={{ height: 12, width: '55%' }} />
    </div>
  );
}
export function BookGridSkeleton({ count = 8 }) {
  return <div className="book-grid" role="status" aria-label="Loading books">{Array.from({ length: count }, (_, i) => <BookCardSkeleton key={i} />)}</div>;
}
export function ListSkeleton({ rows = 3 }) {
  return <div className="list" aria-hidden="true">{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" style={{ height: 84, margin: '12px 0' }} />)}</div>;
}
