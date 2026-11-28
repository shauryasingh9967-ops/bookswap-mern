import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Field } from '../components/BookForm';
import { BRANCHES, SEMESTERS, initials } from '../constants';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, branch: user.branch || '', semester: user.semester ? String(user.semester) : '', college: user.college || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { setErrors({ name: 'Name must be at least 2 characters' }); return; }
    setBusy(true);
    try {
      await updateProfile({ name: form.name.trim(), branch: form.branch, semester: form.semester ? Number(form.semester) : '', college: form.college.trim() });
      toast.success('Profile saved. Your semester page has been refreshed.');
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="page"><div className="container" style={{ maxWidth: 900 }}>
      <h1 className="page-title">Your profile</h1>
      <p className="page-lede">Your branch and semester decide which books appear on the home page.</p>
      <div className="profile-grid">
        <div className="profile-card">
          <span className="avatar">{initials(user.name)}</span>
          <h3>{user.name}</h3><p>{user.email}</p>
          <div className="chips">
            <span className="chip chip-primary">{user.role}</span>
            {user.branch && <span className="chip">{user.branch}</span>}
            {user.semester && <span className="chip">Sem {user.semester}</span>}
          </div>
        </div>
        <form className="panel" onSubmit={submit} noValidate>
          <Field id="pname" label="Full name" error={errors.name}><input id="pname" className="input" value={form.name} onChange={set('name')} /></Field>
          <div className="form-row">
            <Field id="pbranch" label="Branch"><select id="pbranch" className="select" value={form.branch} onChange={set('branch')}><option value="">Not set</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
            <Field id="psem" label="Semester"><select id="psem" className="select" value={form.semester} onChange={set('semester')}><option value="">Not set</option>{SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}</select></Field>
          </div>
          <Field id="pcollege" label="College"><input id="pcollege" className="input" value={form.college} onChange={set('college')} placeholder="Your college or university" /></Field>
          <button className="btn btn-primary" disabled={busy}>{busy ? <span className="spinner" /> : 'Save changes'}</button>
        </form>
      </div>
    </div></div>
  );
}
