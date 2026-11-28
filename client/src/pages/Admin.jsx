import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, booksApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import useDebounce from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import Counter from '../components/Counter';
import { BarChart, DonutChart } from '../components/Charts';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState, StatusBadge } from '../components/States';
import { ListSkeleton } from '../components/Skeleton';
import { SearchIcon } from '../components/Icons';
import { initials, timeAgo, BRANCH_COLORS } from '../constants';

function StatsSection() {
  const stats = useAsync(() => adminApi.stats(), []);
  const prices = useAsync(() => booksApi.priceByBranch(), []);
  if (stats.loading) return <div className="skeleton" style={{ height: 96, marginBottom: 48 }} />;
  if (stats.error) return <ErrorState error={stats.error} onRetry={stats.reload} />;
  const s = stats.data.stats;
  const cards = [
    { label: 'Total users', value: s.totalUsers },
    { label: 'Total books', value: s.totalBooks },
    { label: 'Books sold', value: s.soldBooks },
    { label: 'Sell-through', value: s.totalBooks ? Math.round((s.soldBooks / s.totalBooks) * 100) : 0, suffix: '%' },
  ];
  return (
    <>
      <div className="stat-strip">
        {cards.map((c) => <div key={c.label} className="stat"><b><Counter value={c.value} suffix={c.suffix} /></b><span>{c.label}</span></div>)}
      </div>
      <div className="chart-grid">
        <div className="chart-card"><h3>Books per branch</h3><BarChart data={s.booksPerBranch} labelKey="branch" valueKey="count" colorOf={(d) => BRANCH_COLORS[d.branch]} /></div>
        <div className="chart-card"><h3>Requests by status</h3>{s.requestsByStatus.length ? <DonutChart data={s.requestsByStatus} labelKey="status" valueKey="count" /> : <p>No requests yet.</p>}</div>
        <div className="chart-card"><h3>Top semesters</h3><BarChart data={s.topSemesters} labelKey="semester" valueKey="count" prefix="Sem " /></div>
        <div className="chart-card">
          <h3>Price by branch, in rupees</h3>
          {prices.data ? (
            <table className="price-table" style={{ minWidth: 0 }}><thead><tr><th>Branch</th><th>Avg</th><th>Min</th><th>Max</th></tr></thead>
              <tbody>{prices.data.stats.map((p) => <tr key={p.branch}><td><b>{p.branch}</b></td><td>₹{p.avgPrice}</td><td>₹{p.minPrice}</td><td>₹{p.maxPrice}</td></tr>)}</tbody></table>
          ) : <ListSkeleton rows={2} />}
        </div>
      </div>
    </>
  );
}

function UsersSection() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const q = useDebounce(search, 350);
  const { data, loading, error, reload } = useAsync(() => adminApi.users(q), [q]);
  const toggle = async (u) => {
    try { await adminApi.setBlocked(u._id, !u.isBlocked); toast.success(u.isBlocked ? `${u.name} unblocked` : `${u.name} blocked`); reload(); } catch (e) { toast.error(e.message); }
  };
  return (
    <section className="admin-block">
      <div className="section-head">
        <h2>Users</h2>
        <div className="search-box" style={{ maxWidth: 320 }}><SearchIcon /><input className="input" type="search" placeholder="Search name or email..." aria-label="Search users" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      </div>
      {loading && <ListSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className="table-wrap"><table>
          <thead><tr><th>User</th><th>Role</th><th>Branch / Sem</th><th>Joined</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.users.map((u) => (
              <tr key={u._id}>
                <td><div className="user-cell"><span className="avatar">{initials(u.name)}</span><div><b>{u.name}</b><small>{u.email}</small></div></div></td>
                <td><span className="chip chip-primary">{u.role}</span></td>
                <td>{u.branch ? `${u.branch}, Sem ${u.semester || '-'}` : '-'}</td>
                <td>{timeAgo(u.createdAt)}</td>
                <td><span className={`status ${u.isBlocked ? 'status-rejected' : 'status-accepted'}`}>{u.isBlocked ? 'Blocked' : 'Active'}</span></td>
                <td>{u.role !== 'admin' && <button className={`btn btn-sm ${u.isBlocked ? 'btn-success' : 'btn-danger'}`} onClick={() => toggle(u)}>{u.isBlocked ? 'Unblock' : 'Block'}</button>}</td>
              </tr>
            ))}
            {data.users.length === 0 && <tr><td colSpan="6" className="muted" style={{ textAlign: 'center', padding: 24 }}>No users found</td></tr>}
          </tbody>
        </table></div>
      )}
    </section>
  );
}

function ListingsSection() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => adminApi.books(), []);
  const [del, setDel] = useState(null);
  return (
    <section className="admin-block">
      <div className="section-head"><h2>All listings</h2><p>Remove spam or inappropriate listings.</p></div>
      {loading && <ListSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className="table-wrap"><table>
          <thead><tr><th>Book</th><th>Owner</th><th>Branch / Sem</th><th>Price</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.books.map((b) => (
              <tr key={b._id}>
                <td><Link to={`/books/${b._id}`}><b>{b.title}</b></Link><small className="muted" style={{ display: 'block' }}>{b.author}</small></td>
                <td>{b.owner?.name || 'Deleted user'}</td>
                <td>{b.branch}, Sem {b.semester}</td>
                <td>{b.listingType === 'sell' ? `₹${b.price}` : 'Exchange'}</td>
                <td><StatusBadge status={b.status} /></td>
                <td><button className="btn btn-danger btn-sm" onClick={() => setDel(b)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <ConfirmDialog open={!!del} title="Delete listing?" message={`Remove "${del?.title}" from BookSwap? This cannot be undone.`} onCancel={() => setDel(null)}
        onConfirm={async () => { try { await adminApi.deleteBook(del._id); toast.success('Listing removed'); setDel(null); reload(); } catch (e) { toast.error(e.message); } }} />
    </section>
  );
}

export default function Admin() {
  return (
    <div className="page"><div className="container">
      <h1 className="page-title">Admin dashboard</h1>
      <p className="page-lede">Live platform numbers, calculated by MongoDB aggregation pipelines.</p>
      <StatsSection /><UsersSection /><ListingsSection />
    </div></div>
  );
}
