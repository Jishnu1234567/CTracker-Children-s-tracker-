import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCopy, FaLock } from 'react-icons/fa';
import api, { errMsg } from '../lib/api';
import Loader from '../components/Loader';
import { fmtDateTime, fmtDuration } from '../lib/format';
import mapPhoto from './assets/location-bg.jpg';

const EXPIRY = [
  { v: 15, l: '15 minutes' },
  { v: 60, l: '1 hour' },
  { v: 360, l: '6 hours' },
  { v: 1440, l: '24 hours' },
  { v: 10080, l: '7 days' },
];

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Link copied');
  } catch {
    window.prompt('Copy this link:', text);
  }
}

export default function ShareLinks() {
  const [shares, setShares] = useState(null);
  const [form, setForm] = useState({ label: '', expiresInMinutes: 60, password: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get('/share');
      setShares(res.data.shares);
    } catch (err) {
      toast.error(errMsg(err));
      setShares([]);
    }
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/share', form);
      copy(res.data.share.link);
      setForm({ ...form, label: '', password: '' });
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (s) => {
    if (!window.confirm('Revoke this link? Anyone using it will lose access immediately.')) return;
    try {
      await api.delete(`/share/${s._id}`);
      toast.info('Link revoked');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <>
      <section className="ct-banner mb-4" style={{ backgroundImage: `linear-gradient(110deg, rgba(108,92,231,0.95) 35%, rgba(108,92,231,0.55)), url(${mapPhoto})` }}>
        <h1 className="mb-1">🔗 Share my location</h1>
        <p className="mb-0" style={{ maxWidth: 560 }}>
          Make a link so someone without the app, like a teacher on a school trip, can see where you are for a little while.
          It switches off by itself, and it only updates while <b>Share my location</b> is on.
        </p>
      </section>

      <div className="row g-4">
        <div className="col-lg-4">
          <form className="card card-body" onSubmit={create}>
            <h2 className="h6">New link</h2>
            <input className="form-control mb-2" placeholder="Label (e.g. School trip)" maxLength={60}
              value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            <label className="form-label small mb-1" htmlFor="exp">Expires after</label>
            <select id="exp" className="form-select mb-2" value={form.expiresInMinutes}
              onChange={(e) => setForm({ ...form, expiresInMinutes: Number(e.target.value) })}>
              {EXPIRY.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
            </select>
            <input className="form-control mb-3" placeholder="Password (optional, min 4 chars)" type="text" autoComplete="off"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create & copy link'}</button>
          </form>
        </div>

        <div className="col-lg-8">
          {!shares ? <Loader /> : (
            <div className="list-group">
              {shares.length === 0 && <div className="list-group-item text-secondary text-center py-4">No links yet.</div>}
              {shares.map((s) => (
                <div key={s._id} className={`list-group-item ${s.isLive ? '' : 'bg-light text-secondary'}`}>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <strong>{s.label || 'Untitled link'}</strong>
                    {s.hasPassword && <span className="badge text-bg-light border"><FaLock /> Password</span>}
                    {s.isLive
                      ? <span className="badge text-bg-success">{fmtDuration(new Date(s.expiresAt) - Date.now())}</span>
                      : <span className="badge text-bg-secondary">{s.revoked ? 'Revoked' : 'Expired'}</span>}
                    <span className="small ms-auto">{s.views} view(s)</span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                    <code className="small text-break flex-grow-1">{s.link}</code>
                    {s.isLive && (
                      <>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => copy(s.link)}><FaCopy /> Copy</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => revoke(s)}>Revoke</button>
                      </>
                    )}
                  </div>
                  <div className="small text-secondary mt-1">Created {fmtDateTime(s.createdAt)} · expires {fmtDateTime(s.expiresAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
