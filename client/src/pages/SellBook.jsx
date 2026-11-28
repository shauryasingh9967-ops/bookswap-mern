import { Link, useNavigate, useParams } from 'react-router-dom';
import { booksApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import BookForm from '../components/BookForm';
import { ErrorState, FullPageLoader } from '../components/States';

// One page for both "list a book" (/sell) and "edit a book" (/books/:id/edit).
export default function SellBook() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => (editing ? booksApi.get(id) : Promise.resolve(null)), [id]);

  if (loading) return <FullPageLoader />;
  if (error) return <div className="page"><div className="container"><ErrorState error={error} onRetry={reload} /></div></div>;
  if (editing && data.book.owner._id !== user._id) {
    return <div className="page"><div className="container"><ErrorState error={{ message: 'You can only edit your own listings.' }} /></div></div>;
  }

  const submit = async (payload) => {
    if (editing) {
      await booksApi.update(id, payload);
      toast.success('Listing updated');
      navigate(`/books/${id}`);
    } else {
      const res = await booksApi.create(payload);
      toast.success(res.alertsCreated ? `Listed! ${res.alertsCreated} student${res.alertsCreated > 1 ? 's were' : ' was'} alerted.` : 'Your book is live!');
      navigate(`/books/${res.book._id}`);
    }
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 780 }}>
        <Link to="/dashboard" className="back-link">Back to dashboard</Link>
        <h1 className="page-title">{editing ? 'Edit listing' : 'List a book'}</h1>
        <p className="page-lede">Students who wished for a matching book are alerted as soon as you publish.</p>
        <div className="panel"><BookForm initial={editing ? data.book : undefined} onSubmit={submit} submitLabel={editing ? 'Save changes' : 'Publish listing'} /></div>
      </div>
    </div>
  );
}
