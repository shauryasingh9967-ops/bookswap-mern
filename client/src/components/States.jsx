import { Link } from 'react-router-dom';

export function EmptyIllustration() {
  return (
    <svg viewBox="0 0 200 130" role="img" aria-label="A shelf with one book missing">
      <rect x="22" y="40" width="26" height="76" rx="2" fill="#1d3a6b" />
      <rect x="52" y="26" width="30" height="90" rx="2" fill="#0e6b5e" />
      <rect x="86" y="50" width="24" height="66" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" opacity=".55" />
      <rect x="114" y="34" width="28" height="82" rx="2" fill="#8c2b2b" />
      <rect x="146" y="48" width="30" height="68" rx="2" fill="#a06a14" />
      <rect x="12" y="116" width="176" height="5" rx="2" fill="currentColor" />
    </svg>
  );
}

export function EmptyState({ title, text, actionLabel, actionTo, onAction }) {
  return (
    <div className="empty">
      <EmptyIllustration />
      <h3>{title}</h3>
      <p>{text}</p>
      {actionTo && <Link to={actionTo} className="btn btn-primary">{actionLabel}</Link>}
      {onAction && <button className="btn btn-primary" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="error-box" role="alert">
      <h3>Something went wrong</h3>
      <p>{error?.message || 'Could not load data. Please check your connection.'}</p>
      {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function FullPageLoader() {
  return <div className="loader-screen" role="status" aria-label="Loading"><span className="spinner" /></div>;
}

export function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{status}</span>;
}
