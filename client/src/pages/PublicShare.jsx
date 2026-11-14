import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api, { errMsg } from '../lib/api';
import MapView from '../components/MapView';
import Loader from '../components/Loader';
import { fmtDuration, isOnline, timeAgo } from '../lib/format';
import LogoMark from '../components/LogoMark';

// Public page opened from a share link. No login required.
export default function PublicShare() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [needPassword, setNeedPassword] = useState(false);
  const [password, setPassword] = useState('');
  const passwordRef = useRef('');
  const viewed = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await api.post(`/share/public/${token}`, { password: passwordRef.current, firstView: !viewed.current });
      viewed.current = true;
      setData(res.data);
      setNeedPassword(false);
      setError('');
    } catch (err) {
      if (err.response?.data?.passwordRequired) {
        setNeedPassword(true);
        if (passwordRef.current) setError('Wrong password');
      } else {
        setData(null);
        setError(errMsg(err, 'This link is not available'));
      }
    }
  }, [token]);

  useEffect(() => {
    load();
    const id = setInterval(() => { if (!document.hidden && viewed.current) load(); }, 15000);
    return () => clearInterval(id);
  }, [load]);

  const submitPassword = (e) => {
    e.preventDefault();
    passwordRef.current = password;
    load();
  };

  const loc = data?.lastLocation?.latitude != null ? data.lastLocation : null;

  return (
    <div className="min-vh-100 ct-app-bg">
      <header className="ct-topbar py-2">
        <div className="container d-flex align-items-center gap-2">
          <LogoMark size={34} />
          <Link to="/" className="ct-display fs-4 text-decoration-none" style={{ color: '#0a6cff' }}>C-Tracker</Link>
          <span className="ms-auto ct-tag">📍 Shared live location</span>
        </div>
      </header>

      <main className="container py-4" style={{ maxWidth: 960 }}>
        {needPassword && !data ? (
          <form className="card card-body mx-auto" style={{ maxWidth: 380 }} onSubmit={submitPassword}>
            <h1 className="h5">🔒 This link is password protected</h1>
            {error && <div className="alert alert-danger py-2 small">{error}</div>}
            <input className="form-control mb-3" type="password" placeholder="Password" autoFocus
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="btn btn-primary" disabled={!password}>View location</button>
          </form>
        ) : error && !data ? (
          <div className="alert alert-warning text-center">⚠️ {error}</div>
        ) : !data ? (
          <Loader />
        ) : (
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <h1 className="h5 mb-0">📍 {data.name}{data.label && <span className="text-secondary fw-normal"> · {data.label}</span>}</h1>
                <div className="small text-secondary">
                  {loc ? <>Updated {timeAgo(loc.updatedAt)} {isOnline(loc) ? <span className="badge text-bg-success ms-1">Live</span> : null}</> : 'No location shared yet'}
                </div>
              </div>
              <span className="badge text-bg-light border">Link: {fmtDuration(new Date(data.expiresAt) - Date.now())}</span>
            </div>
            <div className="card-body">
              {loc ? (
                <MapView height={480}
                  markers={[{ id: 'p', lat: loc.latitude, lng: loc.longitude, color: '#4f46e5', text: data.name[0]?.toUpperCase(), popup: data.name }]}
                  path={[...data.trail].reverse().map((p) => [p.latitude, p.longitude])}
                  startLabel="Start of shared trail"
                  fitKey={data.trail.length > 0 ? 'trail' : 'point'} />
              ) : (
                <div className="text-center text-secondary py-5">{data.name} hasn’t shared a location yet. This page refreshes every 15 seconds.</div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
