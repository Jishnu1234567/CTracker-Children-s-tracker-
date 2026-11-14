import { useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import { useAuth } from '../context/auth-context';
import { fmtDateTime } from '../lib/format';
import LazyLottie from '../components/LazyLottie';
import Avatar from '../components/Avatar';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy('profile');
    try {
      const res = await api.put('/user/me', form);
      updateUser(res.data.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    setBusy('pw');
    try {
      await api.put('/user/me/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy('');
    }
  };

  const clearHistory = async () => {
    if (!window.confirm('Delete your entire location history? This cannot be undone.')) return;
    try {
      const res = await api.delete('/location/history');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <section className="ct-hero mb-4">
        <div className="d-flex align-items-center gap-3">
          <Avatar name={user.name} size={72} ring="rgba(255,255,255,0.5)" />
          <div className="flex-grow-1">
            <h1>{user.name}</h1>
            <div className="d-flex flex-wrap gap-2 mt-1">
              <span className="ct-pill">{user.role === 'child' ? '🧒 Kid' : user.role === 'admin' ? '🛡️ Admin' : '👩 Parent'}</span>
              <span className="ct-pill">📧 {user.email}</span>
            </div>
          </div>
          <LazyLottie load={() => import('./assets/useranimated.json')} className="ct-hero-anim d-none d-md-block" />
        </div>
      </section>
      <div className="row g-4">
        <div className="col-lg-6">
          <form className="card card-body" onSubmit={saveProfile}>
            <h2 className="h6 mb-3">Account details</h2>
            <label className="form-label small" htmlFor="pname">Name</label>
            <input id="pname" className="form-control mb-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <label className="form-label small" htmlFor="pemail">Email</label>
            <input id="pemail" className="form-control mb-2" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <label className="form-label small" htmlFor="pphone">Phone</label>
            <input id="pphone" className="form-control mb-3" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <div className="small text-secondary mb-3">
              Account type: <span className="text-capitalize fw-semibold">{user.role}</span> · member since {fmtDateTime(user.createdAt)}
            </div>
            <button className="btn btn-primary align-self-start" disabled={busy === 'profile'}>Save changes</button>
          </form>
        </div>
        <div className="col-lg-6">
          <form className="card card-body mb-4" onSubmit={changePassword}>
            <h2 className="h6 mb-3">Change password</h2>
            <input className="form-control mb-2" type="password" placeholder="Current password" autoComplete="current-password"
              value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            <input className="form-control mb-2" type="password" placeholder="New password (min 6)" autoComplete="new-password"
              value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={6} />
            <input className="form-control mb-3" type="password" placeholder="Confirm new password" autoComplete="new-password"
              value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
            <button className="btn btn-outline-primary align-self-start" disabled={busy === 'pw'}>Change password</button>
          </form>

          {user.role === 'child' && (
            <div className="card card-body border-danger-subtle">
              <h2 className="h6">Privacy</h2>
              <p className="small text-secondary">Delete all location points you have shared so far. Your guardians will no longer see your past trail.</p>
              <button className="btn btn-outline-danger align-self-start" onClick={clearHistory}>Clear my location history</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
