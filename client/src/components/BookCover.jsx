import { useState } from 'react';

// A designed cover (colour comes from the branch). If the owner supplied a photo URL it fades in on top.
export default function BookCover({ book, small = false }) {
  const [state, setState] = useState(book.imageUrl ? 'loading' : 'none');
  return (
    <div className={`cover ${small ? 'sm' : ''}`} data-branch={book.branch} aria-hidden="true">
      <div className="cover-art" />
      <div className="cover-top"><span>{book.branch}</span><span>Sem {book.semester}</span></div>
      <p className="cover-title">{book.title}</p>
      <div className="cover-author">{book.author}</div>
      {book.imageUrl && state !== 'failed' && (
        <img src={book.imageUrl} alt="" loading="lazy" className={`cover-photo ${state === 'loaded' ? 'loaded' : ''}`}
          onLoad={() => setState('loaded')} onError={() => setState('failed')} />
      )}
    </div>
  );
}
