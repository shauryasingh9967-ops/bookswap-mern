import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { wishlistApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);
export const useWishlist = () => useContext(WishlistContext);

// Holds the wishlist so every heart button on every book card stays in sync.
export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    if (!user) { setItems([]); return; }
    try { setItems((await wishlistApi.list()).items); } catch (_) { /* non-critical */ }
  }, [user]);
  useEffect(() => { load(); }, [load]);

  // A book counts as "wished" when one wishlist keyword appears in its title or author.
  const matchFor = useCallback((book) => {
    const hay = `${book.title} ${book.author}`.toLowerCase();
    return items.find((w) => hay.includes(w.wantedTitle)
      && (!w.branch || w.branch === book.branch) && (!w.semester || w.semester === book.semester));
  }, [items]);

  const add = useCallback(async (payload) => {
    const d = await wishlistApi.add(payload);
    setItems((x) => [d.item, ...x]);
    return d.item;
  }, []);
  const remove = useCallback(async (id) => {
    await wishlistApi.remove(id);
    setItems((x) => x.filter((i) => i._id !== id));
  }, []);

  // Heart button on a book card: toggles a wishlist entry using the book's title.
  const toggleForBook = useCallback(async (book) => {
    try {
      const existing = matchFor(book);
      if (existing) { await remove(existing._id); toast.info('Removed from your wishlist'); }
      else { await add({ wantedTitle: book.title, branch: book.branch, semester: book.semester }); toast.success('Added to wishlist. We will alert you about similar listings'); }
    } catch (e) { toast.error(e.message); }
  }, [matchFor, add, remove, toast]);

  const value = useMemo(() => ({ items, add, remove, reload: load, matchFor, toggleForBook }), [items, add, remove, load, matchFor, toggleForBook]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
