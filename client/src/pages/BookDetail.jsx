import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { booksApi, requestsApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import BookCover from '../components/BookCover';
import BookCard from '../components/BookCard';
import Meta from '../components/Meta';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatusBadge, ErrorState } from '../components/States';
import { HeartIcon } from '../components/Icons';
import { initials, timeAgo } from '../constants';

function DetailSkeleton() {
  return (
    <div className="detail-grid" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '4/5', borderRadius: 4 }} />
      <div style={{ display: 'grid', gap: 16 }}>{[60, 30, 40, 120, 90].map((h, i) => <div key={i} className="skeleton" style={{ height: h, width: i === 0 ? '80%' : '100%' }} />)}</div>
    </div>
  );
}

export default function BookDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const wishlist = useWishlist();
  const { data, loading, error, reload } = useAsync(() => booksApi.get(id), [id]);
  const [reqOpen, setReqOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [delOpen, setDelOpen] = useState(false);

  if (loading) return <div className="page"><div className="container"><DetailSkeleton /></div></div>;
  if (error) {
    return (
      <div className="page"><div className="container">
        <ErrorState error={error.status === 404 ? { message: 'This book does not exist or was removed.' } : error} onRetry={error.status === 404 ? undefined : reload} />
        <p style={{ textAlign: 'center', marginTop: 16 }}><Link to="/browse" className="btn btn-primary">Back to browse</Link></p>
      </div></div>
    );
  }

  const { book, similar } = data;
  const isOwner = user && book.owner?._id === user._id;
  const wished = !!wishlist.matchFor(book);
  const canRequest = book.status === 'available';

  const openRequest = () => {
    if (!user) { toast.info('Please log in to send a request'); navigate('/login', { state: { from: `/books/${id}` } }); return; }
    setReqOpen(true);
  };
  const sendRequest = async (e) => {
    e.preventDefault(); setSending(true);
    try {
      await requestsApi.create(book._id, message.trim());
      toast.success('Request sent! The owner has been notified.');
      setReqOpen(false); setMessage('');
    } catch (err) { toast.error(err.message); } finally { setSending(false); }
  };
  const toggleWish = () => { if (!user) { toast.info('Log in to use your wishlist'); return; } wishlist.toggleForBook(book); };
  const remove = async () => {
    try { await booksApi.remove(book._id); toast.success('Listing deleted'); navigate('/dashboard'); } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="page">
      <div className="container">
        <Link to="/browse" className="back-link">Back to browse</Link>
        <div className="detail-grid">
          <div className="detail-cover"><BookCover book={book} /></div>
          <div>
            <div className="status-line">
              <StatusBadge status={book.status} />
              <span>Listed {timeAgo(book.createdAt)}</span>
            </div>
            <h1 className="detail-title">{book.title}</h1>
            <p className="detail-author">by {book.author}</p>
            {book.listingType === 'sell'
              ? <div className="big-price">₹{book.price}</div>
              : <div className="big-swap"><small>Owner wants in exchange</small>{book.exchangeFor}</div>}
            <table className="spec"><tbody>
              <tr><th>Branch</th><td>{book.branch}</td></tr>
              <tr><th>Semester</th><td>{book.semester}</td></tr>
              <tr><th>Condition</th><td>{book.condition}</td></tr>
              <tr><th>Listing</th><td>{book.listingType === 'sell' ? 'For sale' : 'Exchange'}</td></tr>
            </tbody></table>
            {book.description && <div className="about"><h3>About this copy</h3><p style={{ whiteSpace: 'pre-line' }}>{book.description}</p></div>}

            <div className="owner-row">
              <span className="avatar">{initials(book.owner?.name)}</span>
              <div><b>{book.owner?.name}</b><Meta items={[book.owner?.college, book.owner?.branch && `${book.owner.branch}, Semester ${book.owner.semester}`]} />{!book.owner?.college && !book.owner?.branch && <p>BookSwap member</p>}</div>
            </div>

            <div className="detail-actions">
              {isOwner ? (
                <>
                  <Link to={`/books/${book._id}/edit`} className="btn btn-primary">Edit listing</Link>
                  <button className="btn btn-danger" onClick={() => setDelOpen(true)}>Delete listing</button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary btn-lg" onClick={openRequest} disabled={!canRequest}>
                    {canRequest ? (book.listingType === 'sell' ? 'Send request' : 'Propose exchange') : `Book is ${book.status}`}
                  </button>
                  <button className="btn btn-ghost btn-lg" onClick={toggleWish} aria-pressed={wished}><HeartIcon width={18} filled={wished} /> {wished ? 'In wishlist' : 'Add to wishlist'}</button>
                </>
              )}
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section className="section" aria-labelledby="sim">
            <div className="section-head"><h2 id="sim">More for this semester</h2></div>
            <div className="book-grid">{similar.map((b) => <BookCard key={b._id} book={b} />)}</div>
          </section>
        )}
      </div>

      <Modal open={reqOpen} onClose={() => setReqOpen(false)} title="Send a request">
        <form onSubmit={sendRequest}>
          <div className="modal-book"><div className="mini-cover"><BookCover book={book} small /></div><div><b>{book.title}</b><Meta items={[book.owner?.name, book.listingType === 'sell' ? `₹${book.price}` : 'Exchange']} /></div></div>
          <div className="field"><label htmlFor="msg">Message to the owner</label>
            <textarea id="msg" className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Hi! Is this still available? I can meet on campus tomorrow..." />
            <span className="field-hint">{message.length}/500</span></div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setReqOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={sending}>{sending ? <span className="spinner" /> : 'Send request'}</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={delOpen} title="Delete this listing?" message="This will permanently remove the book and its requests. This cannot be undone." onConfirm={remove} onCancel={() => setDelOpen(false)} />
    </div>
  );
}
