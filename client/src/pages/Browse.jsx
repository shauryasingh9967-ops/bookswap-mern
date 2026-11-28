import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { booksApi } from '../api/endpoints';
import useAsync from '../hooks/useAsync';
import useDebounce from '../hooks/useDebounce';
import BookCard from '../components/BookCard';
import Pagination from '../components/Pagination';
import { BookGridSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState } from '../components/States';
import { SearchIcon, CloseIcon } from '../components/Icons';
import { BRANCHES, SEMESTERS, CONDITIONS, SORT_OPTIONS } from '../constants';

const LIMIT = 12;
const KEYS = ['search', 'branch', 'semester', 'condition', 'listingType', 'minPrice', 'maxPrice', 'sort', 'page'];

// Chips where clicking the active one clears it.
function ChipGroup({ label, options, value, onChange, render = (o) => o }) {
  return (
    <div className="filter-group">
      <label>{label}</label>
      <div className="option-chips">
        {options.map((o) => <button key={o} type="button" aria-pressed={String(value) === String(o)} onClick={() => onChange(String(value) === String(o) ? '' : o)}>{render(o)}</button>)}
      </div>
    </div>
  );
}

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const [searchText, setSearchText] = useState(get('search'));
  const [minPrice, setMinPrice] = useState(get('minPrice'));
  const [maxPrice, setMaxPrice] = useState(get('maxPrice'));
  const [drawer, setDrawer] = useState(false);
  const debouncedSearch = useDebounce(searchText, 400);
  const debouncedMin = useDebounce(minPrice, 500);
  const debouncedMax = useDebounce(maxPrice, 500);

  // The URL is the single source of truth, so filtered pages can be shared and the back button works.
  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v === undefined) next.delete(k); else next.set(k, v); });
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => { if (debouncedSearch !== get('search')) update({ search: debouncedSearch }); /* eslint-disable-next-line */ }, [debouncedSearch]);
  useEffect(() => { if (debouncedMin !== get('minPrice')) update({ minPrice: debouncedMin }); /* eslint-disable-next-line */ }, [debouncedMin]);
  useEffect(() => { if (debouncedMax !== get('maxPrice')) update({ maxPrice: debouncedMax }); /* eslint-disable-next-line */ }, [debouncedMax]);

  const query = Object.fromEntries(KEYS.map((k) => [k, get(k)]).filter(([, v]) => v));
  const page = Number(get('page')) || 1;
  const { data, loading, error, reload } = useAsync(() => booksApi.list({ ...query, page, limit: LIMIT }), [params.toString()]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [page]);

  const clearAll = () => { setSearchText(''); setMinPrice(''); setMaxPrice(''); setParams({}, { replace: true }); };
  const active = KEYS.filter((k) => !['sort', 'page'].includes(k) && get(k));
  const labels = { search: 'Search', branch: 'Branch', semester: 'Sem', condition: 'Condition', listingType: 'Type', minPrice: 'Min ₹', maxPrice: 'Max ₹' };
  const clearOne = (k) => { if (k === 'search') setSearchText(''); if (k === 'minPrice') setMinPrice(''); if (k === 'maxPrice') setMaxPrice(''); update({ [k]: '' }); };

  return (
    <div className="page">
      <div className="container">
        <h1 className="page-title">Browse books</h1>
        <p className="page-lede">Textbooks from seniors on your campus. Filter by branch and semester to see what you will actually need.</p>
        <div className="browse-layout">
          <div className={`drawer-backdrop ${drawer ? 'open' : ''}`} onClick={() => setDrawer(false)} />
          <aside className={`filters ${drawer ? 'open' : ''}`} aria-label="Filters">
            <h3>Filters <button className="icon-btn filter-toggle" onClick={() => setDrawer(false)} aria-label="Close filters"><CloseIcon /></button></h3>
            <ChipGroup label="Branch" options={BRANCHES} value={get('branch')} onChange={(v) => update({ branch: v })} />
            <ChipGroup label="Semester" options={SEMESTERS} value={get('semester')} onChange={(v) => update({ semester: v })} />
            <ChipGroup label="Condition" options={CONDITIONS} value={get('condition')} onChange={(v) => update({ condition: v })} />
            <ChipGroup label="Listing type" options={['sell', 'exchange']} value={get('listingType')} onChange={(v) => update({ listingType: v })} render={(o) => (o === 'sell' ? 'For sale' : 'Exchange')} />
            <div className="filter-group">
              <label htmlFor="minp">Price range (₹)</label>
              <div className="price-row">
                <input id="minp" className="input" type="number" min="0" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
                <input className="input" type="number" min="0" placeholder="Max" aria-label="Maximum price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
              </div>
            </div>
            <button className="btn btn-ghost btn-block" onClick={clearAll} disabled={!active.length}>Clear all filters</button>
          </aside>

          <section aria-live="polite">
            <div className="toolbar">
              <div className="search-box">
                <SearchIcon />
                <input className="input" type="search" placeholder="Search title or author..." aria-label="Search books" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
              </div>
              <button className="btn btn-ghost filter-toggle" onClick={() => setDrawer(true)}>Filters{active.length ? ` (${active.length})` : ''}</button>
              <select className="select" style={{ width: 'auto' }} aria-label="Sort books" value={get('sort') || 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {active.length > 0 && (
              <div className="active-filters">
                {active.map((k) => <button key={k} onClick={() => clearOne(k)}>{labels[k]}: {get(k)} ×</button>)}
              </div>
            )}
            {data && !loading && <p className="results-meta">{data.pagination.total} {data.pagination.total === 1 ? 'book' : 'books'} found</p>}
            {loading && <BookGridSkeleton count={LIMIT} />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {!loading && !error && data?.books.length === 0 && (
              <EmptyState title="No books match your filters" text="Try removing a filter or searching with different words. You can also add it to your wishlist and we will alert you when it appears." actionLabel="Clear filters" onAction={clearAll} />
            )}
            {!loading && data?.books.length > 0 && (
              <>
                <div className="book-grid">{data.books.map((b) => <BookCard key={b._id} book={b} />)}</div>
                <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(p) => update({ page: p === 1 ? '' : String(p) })} />
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
