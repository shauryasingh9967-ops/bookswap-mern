import { useState } from 'react';
import { BRANCHES, SEMESTERS, CONDITIONS } from '../constants';

const EMPTY = { title: '', author: '', branch: 'CSE', semester: '1', condition: 'Good', listingType: 'sell', price: '', exchangeFor: '', description: '', imageUrl: '' };

// Defined at module level so inputs keep focus while typing (a component created inside render would remount).
export function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>{children}
      {error ? <span className="field-error" role="alert">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

// Controlled form used for both "list a book" and "edit a book".
export default function BookForm({ initial, onSubmit, submitLabel }) {
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial, semester: String(initial.semester), price: initial.price ?? '' } : EMPTY));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.author.trim()) e.author = 'Author is required';
    if (form.listingType === 'sell' && (form.price === '' || Number(form.price) < 0)) e.price = 'Enter a valid price';
    if (form.listingType === 'exchange' && !form.exchangeFor.trim()) e.exchangeFor = 'Tell us what you want in exchange';
    if (form.imageUrl && !/^https?:\/\/\S+$/i.test(form.imageUrl)) e.imageUrl = 'Enter a valid image link (https://...)';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true); setFormError('');
    const payload = { ...form, semester: Number(form.semester) };
    if (form.listingType === 'sell') { payload.price = Number(form.price); delete payload.exchangeFor; } else { delete payload.price; }
    if (!payload.imageUrl) delete payload.imageUrl;
    try { await onSubmit(payload); } catch (err) { setFormError(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} noValidate>
      {formError && <div className="form-alert" role="alert">{formError}</div>}
      <div className="field">
        <label>Listing type</label>
        <div className="segmented" role="group" aria-label="Listing type">
          {['sell', 'exchange'].map((t) => (
            <button type="button" key={t} aria-pressed={form.listingType === t} onClick={() => setForm((f) => ({ ...f, listingType: t }))}>{t === 'sell' ? 'Sell' : 'Exchange'}</button>
          ))}
        </div>
      </div>
      <div className="form-row">
        <Field id="title" label="Book title" error={errors.title}><input id="title" className="input" value={form.title} onChange={set('title')} placeholder="e.g. Operating System Concepts" maxLength={150} /></Field>
        <Field id="author" label="Author" error={errors.author}><input id="author" className="input" value={form.author} onChange={set('author')} placeholder="e.g. Abraham Silberschatz" maxLength={100} /></Field>
      </div>
      <div className="form-row">
        <Field id="branch" label="Branch"><select id="branch" className="select" value={form.branch} onChange={set('branch')}>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field id="semester" label="Semester"><select id="semester" className="select" value={form.semester} onChange={set('semester')}>{SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}</select></Field>
        <Field id="condition" label="Condition"><select id="condition" className="select" value={form.condition} onChange={set('condition')}>{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></Field>
      </div>
      {form.listingType === 'sell' ? (
        <Field id="price" label="Price (₹)" error={errors.price}><input id="price" type="number" min="0" className="input" value={form.price} onChange={set('price')} placeholder="e.g. 350" /></Field>
      ) : (
        <Field id="exchangeFor" label="I want in exchange" error={errors.exchangeFor} hint="Name the book you are looking for"><input id="exchangeFor" className="input" value={form.exchangeFor} onChange={set('exchangeFor')} placeholder="e.g. Digital Logic Design by Morris Mano" maxLength={150} /></Field>
      )}
      <Field id="imageUrl" label="Cover image link (optional)" error={errors.imageUrl} hint="Paste a direct image URL. A coloured cover is generated if you skip this."><input id="imageUrl" className="input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." /></Field>
      <Field id="description" label="Description (optional)" hint={`${form.description.length}/1000`}><textarea id="description" className="textarea" value={form.description} onChange={set('description')} maxLength={1000} placeholder="Edition, highlights, missing pages, pick-up place..." /></Field>
      <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? <span className="spinner" /> : submitLabel}</button>
    </form>
  );
}
