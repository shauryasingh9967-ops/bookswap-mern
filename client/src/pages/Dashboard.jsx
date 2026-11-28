import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { alertsApi, booksApi, requestsApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import { useAlerts } from '../context/AlertContext';
import BookCover from '../components/BookCover';
import ConfirmDialog from '../components/ConfirmDialog';
import Counter from '../components/Counter';
import { Field } from '../components/BookForm';
import { ListSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, StatusBadge } from '../components/States';
import Meta from '../components/Meta';
import { BRANCHES, SEMESTERS, timeAgo } from '../constants';

const TABS = [
  { id: 'listings', label: 'My listings' }, { id: 'incoming', label: 'Incoming requests' },
  { id: 'sent', label: 'Sent requests' }, { id: 'wishlist', label: 'Wishlist' }, { id: 'alerts', label: 'Alerts' },
];

const Thumb = ({ book }) => <div className="list-thumb"><BookCover book={book} /></div>;

function MyListings({ onChange }) {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => booksApi.mine(), []);
  const [del, setDel] = useState(null);
  const act = async (fn, msg) => { try { await fn(); toast.success(msg); reload(); onChange(); } catch (e) { toast.error(e.message); } };

  if (loading) return <ListSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data.books.length) return <EmptyState title="You have not listed any books" text="Done with a textbook? List it and help a junior save money." actionLabel="List your first book" actionTo="/sell" />;
  return (
    <>
      <div className="list">
        {data.books.map((b) => (
          <div key={b._id} className="list-item">
            <Thumb book={b} />
            <div className="list-main">
              <h4><Link to={`/books/${b._id}`} >{b.title}</Link></h4>
              <Meta items={[b.branch, `Semester ${b.semester}`, b.condition, b.listingType === 'sell' ? `₹${b.price}` : `Exchange for ${b.exchangeFor}`]} />
              <div className="rel"><StatusBadge status={b.status} /></div>
            </div>
            <div className="list-actions">
              {b.status !== 'sold'
                ? <button className="btn btn-success btn-sm" onClick={() => act(() => booksApi.setStatus(b._id, 'sold'), 'Marked as sold')}>Mark sold</button>
                : <button className="btn btn-ghost btn-sm" onClick={() => act(() => booksApi.setStatus(b._id, 'available'), 'Back on the market')}>Relist</button>}
              <Link to={`/books/${b._id}/edit`} className="btn btn-ghost btn-sm">Edit</Link>
              <button className="btn btn-danger btn-sm" onClick={() => setDel(b)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <ConfirmDialog open={!!del} title="Delete this listing?" message={`"${del?.title}" and all its requests will be permanently removed.`}
        onCancel={() => setDel(null)} onConfirm={async () => { await act(() => booksApi.remove(del._id), 'Listing deleted'); setDel(null); }} />
    </>
  );
}

function Requests({ mode, onChange }) {
  const toast = useToast();
  const { reload: reloadAlerts } = useAlerts();
  const { data, loading, error, reload } = useAsync(() => (mode === 'incoming' ? requestsApi.incoming() : requestsApi.sent()), [mode]);
  const act = async (fn, msg) => { try { await fn(); toast.success(msg); reload(); onChange(); reloadAlerts(); } catch (e) { toast.error(e.message); } };

  if (loading) return <ListSkeleton />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data.requests.length) {
    return mode === 'incoming'
      ? <EmptyState title="No requests yet" text="When a student asks for one of your books, it shows up here." actionLabel="List a book" actionTo="/sell" />
      : <EmptyState title="You have not requested anything" text="Find a book you need and send the owner a request." actionLabel="Browse books" actionTo="/browse" />;
  }
  return (
    <div className="list">
      {data.requests.map((r) => (
        <div key={r._id} className="list-item">
          {r.book ? <Thumb book={r.book} /> : <div className="list-thumb" />}
          <div className="list-main">
            <h4>{r.book ? <Link to={`/books/${r.book._id}`} >{r.book.title}</Link> : 'Book removed'}</h4>
            <Meta items={[mode === 'incoming' ? `From ${r.requester?.name}` : `To ${r.owner?.name}`, timeAgo(r.createdAt)]} />
            <div className="rel"><StatusBadge status={r.status} /></div>
            {r.message && <div className="msg-bubble">“{r.message}”</div>}
          </div>
          <div className="list-actions">
            {mode === 'incoming' && r.status === 'pending' && (
              <>
                <button className="btn btn-success btn-sm" onClick={() => act(() => requestsApi.accept(r._id), 'Request accepted. The book is now reserved.')}>Accept</button>
                <button className="btn btn-danger btn-sm" onClick={() => act(() => requestsApi.reject(r._id), 'Request rejected')}>Reject</button>
              </>
            )}
            {mode === 'sent' && ['pending', 'accepted'].includes(r.status) && (
              <button className="btn btn-danger btn-sm" onClick={() => act(() => requestsApi.cancel(r._id), 'Request cancelled')}>Cancel request</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function WishlistTab() {
  const { items, add, remove } = useWishlist();
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ wantedTitle: '', branch: user.branch || '', semester: user.semester ? String(user.semester) : '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.wantedTitle.trim().length < 2) { setError('Enter at least 2 characters'); return; }
    setBusy(true); setError('');
    try {
      await add({ wantedTitle: form.wantedTitle.trim(), branch: form.branch || undefined, semester: form.semester ? Number(form.semester) : undefined });
      setForm((f) => ({ ...f, wantedTitle: '' })); toast.success('Added. You will be alerted when a match is listed.');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div>
      <form className="panel" onSubmit={submit} noValidate style={{ marginBottom: 'var(--s5)' }}>
        <h3>Wish for a book</h3>
        <p>Enter a keyword (a word from the title or author). Optionally narrow by branch and semester.</p>
        <div className="form-row" style={{ alignItems: 'start' }}>
          <Field id="wt" label="Keyword" error={error}><input id="wt" className="input" value={form.wantedTitle} onChange={(e) => { setForm({ ...form, wantedTitle: e.target.value }); setError(''); }} placeholder="e.g. operating system" /></Field>
          <Field id="wb" label="Branch"><select id="wb" className="select" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}><option value="">Any</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field id="ws" label="Semester"><select id="ws" className="select" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}><option value="">Any</option>{SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}</select></Field>
        </div>
        <button className="btn btn-primary" disabled={busy}>{busy ? <span className="spinner" /> : 'Add to wishlist'}</button>
      </form>
      {items.length === 0 ? <EmptyState title="Your wishlist is empty" text="Add a keyword above, or tap the heart on any book card." /> : (
        <div className="list">
          {items.map((w) => (
            <div key={w._id} className="list-item">
              <div className="list-main"><h4 style={{ textTransform: 'capitalize' }}>{w.wantedTitle}</h4>
                <div className="chips rel">{w.branch ? <span className="chip chip-primary">{w.branch}</span> : <span className="chip">Any branch</span>}{w.semester ? <span className="chip">Sem {w.semester}</span> : <span className="chip">Any semester</span>}</div></div>
              <button className="btn btn-danger btn-sm" onClick={async () => { try { await remove(w._id); toast.info('Removed from wishlist'); } catch (e) { toast.error(e.message); } }}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AlertsTab() {
  const { alerts, unread, markRead, markAllRead } = useAlerts();
  if (!alerts.length) return <EmptyState title="No alerts yet" text="Add books to your wishlist and we will notify you the moment a match is listed." actionLabel="Open wishlist" actionTo="/dashboard?tab=wishlist" />;
  return (
    <div>
      {unread > 0 && <div className="row" style={{ justifyContent: 'flex-end', marginBottom: 12 }}><button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all {unread} as read</button></div>}
      <div className="list">
        {alerts.map((a) => (
          <div key={a._id} className={`list-item alert-item ${a.isRead ? 'read' : ''}`}>
            <span className="dot" />
            <div className="list-main"><h4 style={{ fontSize: '.97rem', fontWeight: 600 }}>{a.message}</h4><p>{timeAgo(a.createdAt)}</p></div>
            <div className="list-actions">
              {a.book?._id && <Link to={`/books/${a.book._id}`} className="btn btn-primary btn-sm" onClick={() => !a.isRead && markRead(a._id)}>View book</Link>}
              {!a.isRead && <button className="btn btn-ghost btn-sm" onClick={() => markRead(a._id)}>Mark read</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const wishlist = useWishlist();
  const { unread } = useAlerts();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'listings';
  const stats = useAsync(() => booksApi.myStats(), []);
  const incomingCount = useAsync(() => requestsApi.incoming().then((d) => d.requests.filter((r) => r.status === 'pending').length), [tab]);
  const s = stats.data?.stats;

  const counts = { incoming: incomingCount.data || 0, wishlist: wishlist.items.length, alerts: unread };
  const cards = [
    { label: 'Total listings', value: s?.total },
    { label: 'Books sold', value: s?.sold },
    { label: 'Pending requests', value: s?.pendingRequests },
    { label: 'Unread alerts', value: unread },
  ];

  return (
    <div className="page"><div className="container">
      <div className="dash-head">
        <div><h1>Hi, {user.name.split(' ')[0]}</h1><p>Your listings, requests, wishlist and alerts in one place.</p></div>
        <Link to="/sell" className="btn btn-primary">List a book</Link>
      </div>
      <div className="stat-strip">
        {cards.map((c) => (
          <div className="stat" key={c.label}><b>{c.value === undefined ? '–' : <Counter value={c.value} />}</b><span>{c.label}</span></div>
        ))}
      </div>
      <div className="tabs" role="tablist" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setParams({ tab: t.id }, { replace: true })}>
            {t.label}{counts[t.id] > 0 && <span className="count">{counts[t.id]}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'listings' && <MyListings onChange={stats.reload} />}
        {tab === 'incoming' && <Requests mode="incoming" onChange={stats.reload} />}
        {tab === 'sent' && <Requests mode="sent" onChange={stats.reload} />}
        {tab === 'wishlist' && <WishlistTab />}
        {tab === 'alerts' && <AlertsTab />}
      </div>
    </div></div>
  );
}
