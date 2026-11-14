import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { errMsg } from '../lib/api';
import AuthShell from './AuthShell';

const ROLES = [
  { value: 'parent', emoji: '👩', title: 'I’m a parent', desc: 'Keep an eye on my kids' },
  { value: 'child', emoji: '🧒', title: 'I’m a kid', desc: 'Share where I am & get help' },
];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', role: 'parent' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Please enter your name');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      const { confirm: _confirm, ...payload } = form;
      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errMsg(err, 'Registration failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      loadAnimation={() => import('./assets/people.json')}
      sideTitle="Join your family circle 💜"
      sideText="Parents and kids each make their own account, then link up in one tap."
      title="Create your account"
      subtitle="First, tell us who you are."
    >
      <form onSubmit={handleSubmit} noValidate>
        {error && <div className="alert alert-danger py-2 rounded-4">{error}</div>}

        <div className="row g-2 mb-4" role="radiogroup" aria-label="Account type">
          {ROLES.map((r) => (
            <div className="col-6" key={r.value}>
              <input type="radio" className="btn-check" name="role" id={`role-${r.value}`} value={r.value}
                checked={form.role === r.value} onChange={set('role')} />
              <label className="ct-role-card" htmlFor={`role-${r.value}`}>
                <span className="fs-1 lh-1">{r.emoji}</span>
                <span className="fw-bold">{r.title}</span>
                <span className="small text-secondary">{r.desc}</span>
              </label>
            </div>
          ))}
        </div>

        <div className="row g-2">
          <div className="col-sm-6">
            <label className="form-label fw-bold small" htmlFor="rname">Name</label>
            <input id="rname" className="form-control" autoComplete="name" value={form.name} onChange={set('name')} required />
          </div>
          <div className="col-sm-6">
            <label className="form-label fw-bold small" htmlFor="rphone">Phone <span className="text-secondary fw-normal">(optional)</span></label>
            <input id="rphone" className="form-control" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />
          </div>
          <div className="col-12">
            <label className="form-label fw-bold small" htmlFor="remail">Email</label>
            <input id="remail" className="form-control" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
            {form.role === 'child' && <div className="form-text">Your parent will use this email to find you.</div>}
          </div>
          <div className="col-sm-6">
            <label className="form-label fw-bold small" htmlFor="rpw">Password</label>
            <input id="rpw" className="form-control" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required />
          </div>
          <div className="col-sm-6">
            <label className="form-label fw-bold small" htmlFor="rpw2">Confirm password</label>
            <input id="rpw2" className="form-control" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
          </div>
        </div>

        <button className="btn btn-primary btn-lg w-100 mt-4" disabled={busy}>
          {busy ? 'Creating your account…' : `Create ${form.role === 'child' ? 'kid' : 'parent'} account`}
        </button>
      </form>
      <p className="text-center mt-4 mb-0">
        Already have an account? <Link to="/login" className="fw-bold">Log in</Link>
      </p>
    </AuthShell>
  );
}
