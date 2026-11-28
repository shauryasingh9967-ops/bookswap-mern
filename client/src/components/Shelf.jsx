import { Link } from 'react-router-dom';

const hash = (s = '') => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);

// A row of book spines standing on a shelf. Width and height vary per book (stable, based on the title).
// Interactive spines link to the book and lift when hovered; static ones are used as decoration.
export default function Shelf({ books, interactive = true, scale, label = 'Recently listed books' }) {
  return (
    <div className="shelf-wrap">
      <div className="shelf" role={interactive ? 'list' : 'presentation'} aria-label={interactive ? label : undefined} style={scale ? { '--scale': scale } : undefined}>
        {books.map((b, i) => {
          const h = hash(b.title + (b._id || ''));
          const style = { '--w': `${34 + (h % 22)}px`, '--h': `${215 + ((h >> 4) % 90)}px`, '--i': i };
          const edge = i < 2 ? 'left' : i > books.length - 3 ? 'right' : undefined;
          const inner = (
            <>
              <span className="spine-code">{b.branch}</span>
              <span className="spine-title">{b.title}</span>
              <span className="spine-sem">{b.semester}</span>
              {interactive && (
                <span className="spine-tip"><b>{b.title}</b><span>{b.author}</span><span>{b.listingType === 'sell' ? `₹${b.price}` : 'Swap'}, Sem {b.semester}</span></span>
              )}
            </>
          );
          return interactive
            ? <Link key={b._id} to={`/books/${b._id}`} className="spine" data-branch={b.branch} data-edge={edge} style={style} role="listitem" aria-label={`${b.title} by ${b.author}`}>{inner}</Link>
            : <span key={b._id || i} className="spine" data-branch={b.branch} style={style}>{inner}</span>;
        })}
      </div>
    </div>
  );
}
