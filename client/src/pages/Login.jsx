import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { errMsg } from '../lib/api';
import { homeFor } from '../lib/roles';
import AuthShell from './AuthShell';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      navigate(from && from !== '/login' ? from : homeFor(user.role), { replace: true });
    } catch (err) {
      setError(errMsg(err, 'Login failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      loadAnimation={() => import('./assets/useranimated.json')}
      sideTitle="Welcome back! 👋"
      sideText="Your family is just one login away."
      title="Log in"
      subtitle="Good to see you again."
    >
      <form onSubmit={handleLogin} noValidate>
        {error && <div className="alert alert-danger py-2 rounded-4">{error}</div>}
        <label className="form-label fw-bold" htmlFor="email">Email</label>
        <input id="email" className="form-control form-control-lg mb-3" type="email" autoComplete="email" required placeholder="you@example.com"
          value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label className="form-label fw-bold" htmlFor="password">Password</label>
        <div className="input-group mb-4">
          <input id="password" className="form-control form-control-lg" type={showPw ? 'text' : 'password'} autoComplete="current-password" required
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button type="button" className="btn btn-soft" style={{ borderRadius: '0 14px 14px 0' }} onClick={() => setShowPw((s) => !s)}
            aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? '🙈' : '👁️'}</button>
        </div>
        <button className="btn btn-primary btn-lg w-100" disabled={busy || !form.email || !form.password}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="text-center mt-4 mb-0">
        New here? <Link to="/register" className="fw-bold">Create an account</Link>
      </p>
    </AuthShell>
  );
}
