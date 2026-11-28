import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { booksApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import Counter from '../components/Counter';
import Shelf from '../components/Shelf';
import BookCard from '../components/BookCard';
import { BookGridSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/States';
import { BRANCHES, SEMESTERS } from '../constants';

// The finder sends students straight to the filtered catalogue.
function Finder({ user }) {
  const navigate = useNavigate();
  const [branch, setBranch] = useState(user?.branch || '');
  const [semester, setSemester] = useState(user?.semester ? String(user.semester) : '');
  const submit = (e) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (branch) q.set('branch', branch);
    if (semester) q.set('semester', semester);
    navigate(`/browse${q.toString() ? `?${q}` : ''}`);
  };
  return (
    <form className="finder" onSubmit={submit}>
      <h2>Find books for your semester</h2>
      <div className="form-row">
        <div className="field"><label htmlFor="f-branch">Branch</label>
          <select id="f-branch" className="select" value={branch} onChange={(e) => setBranch(e.target.value)}><option value="">Any branch</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div className="field"><label htmlFor="f-sem">Semester</label>
          <select id="f-sem" className="select" value={semester} onChange={(e) => setSemester(e.target.value)}><option value="">Any</option>{SEMESTERS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <button className="btn btn-primary btn-lg btn-block">Show books</button>
      <p className="finder-alt">Finished with a book? <Link to="/sell">List it for sale or swap</Link></p>
    </form>
  );
}

function Hero({ user, books, stats }) {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-top">
          <div>
            <h1>Your senior already finished this book.</h1>
            <p className="hero-sub">Buy or swap second-hand textbooks with students in your own branch and semester. Agree the price with the owner and meet on campus.</p>
          </div>
          <Finder user={user} />
        </div>
        {books ? <Shelf books={books} /> : <div className="skeleton" style={{ height: 330 }} aria-hidden="true" />}
        <div className="stats-line">
          {[['books on the shelf', stats?.books], ['students', stats?.students], ['books handed over', stats?.swaps]].map(([label, v]) => (
            <div className="stat-inline" key={label}><b>{v === undefined ? '-' : <Counter value={v} />}</b><span>{label}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}

// "Books for my semester": built from the logged-in student's branch + semester.
function ForMySemester({ user }) {
  const { data, loading, error, reload } = useAsync(() => booksApi.forMe({ limit: 8 }), [user._id, user.branch, user.semester]);
  const incomplete = data?.profileIncomplete;
  return (
    <section className="section">
      <div className="container">
        <div className="semester-head">
          <div>
            <h2>{user.branch && user.semester ? `Books for ${user.branch}, semester ${user.semester}` : 'Books for your semester'}</h2>
            <p>{user.branch && user.semester ? 'Matched to your profile, newest first.' : 'Add your branch and semester and this list fills itself.'}</p>
          </div>
          <Link to="/profile" className="btn btn-ghost btn-sm">{user.branch ? 'Change branch or semester' : 'Complete profile'}</Link>
        </div>
        {loading && <BookGridSkeleton count={4} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && incomplete && <EmptyState title="Set your branch and semester" text="We use them to show the books you need this semester." actionLabel="Open profile" actionTo="/profile" />}
        {!loading && !error && !incomplete && data?.books.length === 0 && <EmptyState title="No books for your semester yet" text="Add the title to your wishlist and we will alert you the moment someone lists it." actionLabel="Open wishlist" actionTo="/dashboard?tab=wishlist" />}
        {!loading && data?.books.length > 0 && (
          <>
            <div className="book-grid">{data.books.map((b) => <BookCard key={b._id} book={b} />)}</div>
            {data.pagination.total > data.books.length && <p style={{ marginTop: 'var(--s5)' }}><Link to={`/browse?branch=${user.branch}&semester=${user.semester}`}>See all {data.pagination.total} books for semester {user.semester}</Link></p>}
          </>
        )}
      </div>
    </section>
  );
}

const STEPS = [
  { title: 'List the book', text: 'Add the title, branch, semester and condition, then set a price or name the book you would like in exchange.' },
  { title: 'Get requests', text: 'Students in that branch and semester see it first. Anyone with a matching wishlist entry is alerted the moment it goes up.' },
  { title: 'Hand it over', text: 'Accept one request, meet on campus and mark the book sold. The other requests are declined automatically.' },
];

export default function Home() {
  const { user } = useAuth();
  const stats = useAsync(() => booksApi.publicStats(), []);
  const shelf = useAsync(() => booksApi.list({ limit: 24, sort: 'newest' }), []);
  const recent = useAsync(() => booksApi.list({ limit: 8, sort: 'newest' }), []);

  return (
    <>
      <Hero user={user} books={shelf.data?.books} stats={stats.data?.stats} />
      {user && <ForMySemester user={user} />}

      <section className="section">
        <div className="container">
          <div className="section-head"><h2>Just added</h2><Link to="/browse">Browse all books</Link></div>
          {recent.loading && <BookGridSkeleton count={4} />}
          {recent.error && <ErrorState error={recent.error} onRetry={recent.reload} />}
          {recent.data && <div className="book-grid">{recent.data.books.map((b) => <BookCard key={b._id} book={b} />)}</div>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><h2>How a swap works</h2></div>
          <ol className="steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {STEPS.map((s, i) => (
              <li key={s.title} className="step"><small>Step {i + 1}</small><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="closing">
        <div className="container">
          <div>
            <h2>Finished with a textbook? Someone a year below needs it.</h2>
            <p>Listing takes about a minute.</p>
          </div>
          <Link to={user ? '/sell' : '/register'} className="btn btn-lg">{user ? 'List a book' : 'Create an account'}</Link>
        </div>
      </section>
    </>
  );
}
