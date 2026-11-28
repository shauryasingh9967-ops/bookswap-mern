import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field } from '../components/BookForm';
import BrandMark from '../components/BrandMark';
import Shelf from '../components/Shelf';
import { BRANCHES, SEMESTERS } from '../constants';

const SHELF_BOOKS = [
  ['CSE', 'Operating System Concepts', 5], ['ECE', 'Signals and Systems', 4], ['ME', 'Engineering Thermodynamics', 3],
  ['CSE', 'Database System Concepts', 5], ['CE', 'Structural Analysis', 6], ['EE', 'Electrical Machines', 4],
  ['IT', 'Computer Networks', 5], ['CSE', 'Discrete Mathematics', 3], ['ME', 'Fluid Mechanics', 4], ['ECE', 'Digital Electronics', 3],
].map(([branch, title, semester], i) => ({ _id: `a${i}`, branch, title, semester }));

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-art">
        <Link to="/" className="brand"><BrandMark />BookSwap</Link>
        <div>
          <h2>The book you need is on a senior's shelf.</h2>
          <p>List the textbooks you have finished, or request the ones you still need, filtered by your branch and semester.</p>
        </div>
        <Shelf books={SHELF_BOOKS} interactive={false} />
      </aside>
      <main className="auth-form-side">
        <div className="auth-card">
          <Link to="/" className="brand auth-brand"><BrandMark />BookSwap</Link>
          <h1>{title}</h1><p className="lede">{subtitle}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <Field id={id} label={label} error={error}>
      <div className="input-wrap">
        <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder="••••••••" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
      </div>
    </Field>
  );
}

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!EMAIL_RX.test(form.email)) err.email = 'Enter a valid email address';
    if (!form.password) err.password = 'Password is required';
    setErrors(err); setFormError('');
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (ex) { setFormError(ex.message); } finally { setBusy(false); }
  };
  const fillDemo = (email, password) => setForm({ email, password });

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your listings and requests." footer={<>New to BookSwap? <Link to="/register">Create an account</Link></>}>
      <form onSubmit={submit} noValidate>
        {formError && <div className="form-alert" role="alert">{formError}</div>}
        <Field id="email" label="Email" error={errors.email}><input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@college.edu" /></Field>
        <PasswordField id="password" label="Password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="current-password" />
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" /> : 'Log in'}</button>
      </form>
      <div className="demo-box">
        <b>Demo accounts</b><div className="row"><button type="button" onClick={() => fillDemo('aarav@bookswap.com', 'Student@123')}>Fill student login</button><button type="button" onClick={() => fillDemo('admin@bookswap.com', 'Admin@123')}>Fill admin login</button></div>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', branch: '', semester: '', college: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const strength = [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(form.password)).length;

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (form.name.trim().length < 2) err.name = 'Name must be at least 2 characters';
    if (!EMAIL_RX.test(form.email)) err.email = 'Enter a valid email address';
    if (form.password.length < 6) err.password = 'Password must be at least 6 characters';
    if (form.confirm !== form.password) err.confirm = 'Passwords do not match';
    setErrors(err); setFormError('');
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const body = { name: form.name.trim(), email: form.email.trim(), password: form.password };
      if (form.branch) body.branch = form.branch;
      if (form.semester) body.semester = Number(form.semester);
      if (form.college.trim()) body.college = form.college.trim();
      const user = await register(body);
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}!`);
      navigate('/', { replace: true });
    } catch (ex) { setFormError(ex.message); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Join your campus book exchange in under a minute." footer={<>Already a member? <Link to="/login">Log in</Link></>}>
      <form onSubmit={submit} noValidate>
        {formError && <div className="form-alert" role="alert">{formError}</div>}
        <Field id="name" label="Full name" error={errors.name}><input id="name" className="input" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Shaurya Sharma" /></Field>
        <Field id="email" label="Email" error={errors.email}><input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@college.edu" /></Field>
        <div className="form-row">
          <Field id="branch" label="Branch"><select id="branch" className="select" value={form.branch} onChange={set('branch')}><option value="">Select</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field id="semester" label="Semester"><select id="semester" className="select" value={form.semester} onChange={set('semester')}><option value="">Select</option>{SEMESTERS.map((s) => <option key={s} value={s}>Sem {s}</option>)}</select></Field>
        </div>
        <Field id="college" label="College (optional)"><input id="college" className="input" value={form.college} onChange={set('college')} placeholder="K.R. Mangalam University" /></Field>
        <PasswordField id="password" label="Password" value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" />
        {form.password && (
          <div style={{ marginTop: -8, marginBottom: 16 }} aria-live="polite">
            <div className="row" style={{ gap: 4 }}>{[0, 1, 2, 3].map((i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < strength ? ['#b42318', '#c9861a', '#2750e0', '#1b7f4b'][strength - 1] : 'var(--surface-2)' }} />)}</div>
            <span className="field-hint">{['Too weak', 'Weak', 'Okay', 'Good', 'Strong'][strength]}</span>
          </div>
        )}
        <PasswordField id="confirm" label="Confirm password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <span className="spinner" /> : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
