import { Link } from 'react-router-dom';
import BookCover from './BookCover';
import { HeartIcon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function BookCard({ book }) {
  const { user } = useAuth();
  const wishlist = useWishlist();
  const toast = useToast();
  const wished = !!wishlist.matchFor(book);

  const onHeart = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { toast.info('Log in to save books to your wishlist'); return; }
    wishlist.toggleForBook(book);
  };

  return (
    <article className="book-card">
      <div className="book-cover">
        <BookCover book={book} />
        {book.status === 'reserved' && <div className="cover-status">Reserved</div>}
        <button className={`heart ${wished ? 'active' : ''}`} onClick={onHeart} aria-pressed={wished}
          aria-label={wished ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`}>
          <HeartIcon filled={wished} />
        </button>
      </div>
      <div>
        <h3 className="book-title"><Link to={`/books/${book._id}`} className="stretched">{book.title}</Link></h3>
        <p className="book-author">{book.author}</p>
        <div className="book-foot">
          {book.listingType === 'sell'
            ? <span className="price">₹{book.price}</span>
            : <span className="swap-line">Swap for {book.exchangeFor}</span>}
          <span className={`cond cond-${book.condition}`}>{book.condition}</span>
        </div>
      </div>
    </article>
  );
}
