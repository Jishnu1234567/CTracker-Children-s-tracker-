import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal, Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import { useAuth } from '../context/auth-context';
import usePolling from '../hooks/usePolling';
import useLocationTracker, { getCurrentPosition } from '../hooks/useLocationTracker';
import MapView from '../components/MapView';
import AlertItem from '../components/AlertItem';
import Avatar from '../components/Avatar';
import { timeAgo } from '../lib/format';
import LazyLottie from '../components/LazyLottie';
import LoopVideo from '../components/LoopVideo';
import locationClip from './assets/Location.mp4';
import kidArt from './assets/Location tracking-bro.svg';
import { CHECKIN_PRESETS, avatarColor, firstName, greeting, placeEmoji } from '../lib/fun';

const TRACKING_KEY = 'ct_tracking';

export default function ChildDashboard() {
  const { user } = useAuth();
  const [tracking, setTracking] = useState(() => localStorage.getItem(TRACKING_KEY) === 'on');
  const { position, error: trackError, lastSentAt } = useLocationTracker(tracking);
  const [links, setLinks] = useState({ parents: [], requests: [] });
  const [zones, setZones] = useState([]);
  const [activity, setActivity] = useState([]);
  const [contactsCount, setContactsCount] = useState(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [sosMsg, setSosMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [checkingIn, setCheckingIn] = useState('');
  const [, forceTick] = useState(0);

  useEffect(() => {
    localStorage.setItem(TRACKING_KEY, tracking ? 'on' : 'off');
  }, [tracking]);

  // Re-render every 15 s so "x min ago" labels stay fresh.
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, []);

  const load = async () => {
    try {
      const [l, g, a, c] = await Promise.all([
        api.get('/links'),
        api.get('/geofences'),
        api.get('/alerts', { params: { limit: 5 } }),
        api.get('/contacts'),
      ]);
      setLinks(l.data);
      setZones(g.data.geofences);
      setActivity(a.data.alerts);
      setContactsCount(c.data.contacts.length);
    } catch (err) {
      toast.error(errMsg(err, 'Could not load your home screen'), { toastId: 'child-load' });
    }
  };
  usePolling(load, 20000);

  const respond = async (req, accept) => {
    try {
      if (accept) await api.put(`/links/${req.linkId}/accept`);
      else await api.delete(`/links/${req.linkId}`);
      toast.success(accept ? `🎉 ${firstName(req.user.name)} is now in your family circle` : 'Request declined');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const removeParent = async (p) => {
    if (!window.confirm(`Stop sharing your location with ${p.user.name}?`)) return;
    try {
      await api.delete(`/links/${p.linkId}`);
      toast.info('Removed from your family circle');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const sendSOS = async () => {
    setSending(true);
    const pos = position || (await getCurrentPosition());
    try {
      const res = await api.post('/alerts/panic', { ...(pos || {}), message: sosMsg });
      toast.success('🚨 SOS sent! Your family has been told.');
      if (res.data.note) toast.info(res.data.note, { autoClose: 8000 });
      if (!pos) toast.warning('We couldn’t find your location, so it wasn’t included.');
      setSosOpen(false);
      setSosMsg('');
      load();
    } catch (err) {
      toast.error(errMsg(err, 'Failed to send SOS. Try again or call someone.'));
    } finally {
      setSending(false);
    }
  };

  const checkIn = async (preset) => {
    setCheckingIn(preset.text);
    const pos = position || (await getCurrentPosition(5000));
    try {
      await api.post('/alerts/checkin', { ...(pos || {}), message: preset.text });
      toast.success(`${preset.emoji} Sent “${preset.text}” to your family`);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setCheckingIn('');
    }
  };

  const imSafe = async (a) => {
    try {
      await api.put(`/alerts/${a._id}/resolve`);
      toast.success('💚 Glad you’re safe!');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const loc = position || (user.lastLocation?.latitude != null ? user.lastLocation : null);
  const hereZone = zones.find((z) => z.isActive && z.childInside);
  const g = greeting();
  const activeSOS = activity.find((a) => a.type === 'panic' && a.status === 'active');

  let shareLine;
  if (!tracking) shareLine = 'Tap to let your family see where you are';
  else if (trackError) shareLine = trackError;
  else if (lastSentAt) shareLine = `Your family can see you · updated ${timeAgo(lastSentAt)}`;
  else shareLine = 'Finding you…';

  return (
    <>
      <section className={`ct-hero ct-hero-art-wrap ct-hero-kid ${activeSOS ? 'is-danger' : ''} mb-4 ct-fade-up`}>
        <div className="row align-items-center g-3 position-relative" style={{ zIndex: 1 }}>
          <div className="col-md-8">
            <div className="d-flex align-items-center gap-3">
              <Avatar name={user.name} size={72} ring="rgba(255,255,255,0.5)" />
              <div>
                <h1>{g.text}, {firstName(user.name)}! {g.emoji}</h1>
                <div className="ct-hero-sub">
                  {hereZone ? <>You’re at <b>{hereZone.name}</b> {placeEmoji(hereZone.name)}</> : 'Have a great day and stay safe!'}
                </div>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <span className="ct-pill">{tracking ? '📡 Sharing location' : '📴 Not sharing'}</span>
              <span className="ct-pill">💜 {links.parents.length} in my family</span>
              <span className="ct-pill">🛡️ {zones.filter((z) => z.isActive).length} safe places</span>
            </div>
          </div>
          <div className="col-md-4 d-none d-md-block text-end">
            <img src={kidArt} alt="" className="ct-hero-img" />
          </div>
        </div>
      </section>

      {links.requests.map((r) => (
        <div key={r.linkId} className="card mb-3 ct-fade-up" style={{ background: 'linear-gradient(135deg,#fff6e0,#ffe9b8)' }}>
          <div className="card-body d-flex flex-wrap align-items-center gap-3">
            <Avatar name={r.user.name} size={52} />
            <div className="flex-grow-1">
              <div className="fw-bold fs-5">💌 {r.user.name} wants to join your family circle</div>
              <div className="small text-secondary">They’ll be able to see where you are and get your SOS alerts. ({r.user.email})</div>
            </div>
            <button className="btn btn-success" onClick={() => respond(r, true)}>Yes, accept</button>
            <button className="btn btn-light" onClick={() => respond(r, false)}>No thanks</button>
          </div>
        </div>
      ))}

      {activeSOS && (
        <div className="card mb-3 border-0" style={{ background: '#fff5f5' }}>
          <div className="card-body d-flex flex-wrap align-items-center gap-3">
            <div className="fs-2">🚨</div>
            <div className="flex-grow-1"><b>Your SOS is active.</b> Your family has been told. When you’re OK, let them know.</div>
            <button className="btn btn-success" onClick={() => imSafe(activeSOS)}>💚 I’m safe now</button>
          </div>
        </div>
      )}

      <div className="row g-3">
        <div className="col-md-6 col-lg-4">
          <div className="ct-sos-tile">
            <button className="ct-sos-btn" onClick={() => setSosOpen(true)} aria-label="Send SOS alert">SOS</button>
            <div className="ct-tile-title mt-3">Need help?</div>
            <div className="small" style={{ opacity: 0.95 }}>
              Press SOS and {links.parents.length + (contactsCount || 0) || 'your'} {links.parents.length + (contactsCount || 0) === 1 ? 'person' : 'people'} will know where you are.
            </div>
          </div>
        </div>

        <div className="col-md-6 col-lg-4">
          <label className={`ct-tile ct-share-toggle ${tracking ? 'mint' : 'off'}`}>
            <input type="checkbox" role="switch" checked={tracking} onChange={(e) => setTracking(e.target.checked)} aria-label="Share my location" />
            {tracking && <><span className="ct-radar" /><span className="ct-radar r2" /></>}
            <div className="d-flex justify-content-between align-items-start">
              <span className="ct-tile-emoji">{tracking ? '📡' : '📴'}</span>
              <span className={`ct-switch ${tracking ? 'on' : ''}`} aria-hidden="true" />
            </div>
            <div className="ct-tile-title mt-2">{tracking ? 'Sharing my location' : 'Share my location'}</div>
            <div className={`small ${trackError && tracking ? 'text-danger' : 'text-secondary'}`}>{shareLine}</div>
            <Link to="/phone-setup" className="small fw-bold mt-auto pt-2 position-relative" style={{ zIndex: 1 }} onClick={(e) => e.stopPropagation()}>
              📱 Share even when my phone is locked →
            </Link>
          </label>
        </div>

        <div className="col-lg-4">
          <div className="ct-tile sun">
            <span className="ct-tile-emoji">👋</span>
            <div className="ct-tile-title">Check in</div>
            <div className="small text-secondary mb-2">Tell your family how you’re doing with one tap.</div>
            <div className="d-flex flex-wrap gap-2">
              {CHECKIN_PRESETS.map((p) => (
                <button key={p.text} className="ct-chip" disabled={!!checkingIn || links.parents.length === 0}
                  onClick={() => checkIn(p)} title={links.parents.length === 0 ? 'Add a family member first' : undefined}>
                  {checkingIn === p.text ? '⏳' : p.emoji} {p.text}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mt-1">
        <div className="col-lg-7">
          <h2 className="ct-section-title">📍 Where I am</h2>
          <div className="card p-2">
            {loc ? (
              <MapView height={300} fitKey={position ? 'live' : 'saved'}
                markers={[{ id: 'me', lat: loc.latitude, lng: loc.longitude, color: avatarColor(user.name), text: user.name[0]?.toUpperCase(), popup: 'This is you!' }]}
                circles={zones.filter((z) => z.isActive).map((z) => ({ id: z._id, lat: z.latitude, lng: z.longitude, radius: z.radius, label: `${placeEmoji(z.name)} ${z.name}` }))}
              />
            ) : (
              <div className="ct-empty">
                <LoopVideo src={locationClip} className="ct-empty-clip" />
                <div>Turn on <b>Share my location</b> to see yourself on the map.</div>
              </div>
            )}
          </div>

          <h2 className="ct-section-title">🛡️ My safe places</h2>
          {zones.length === 0 ? (
            <div className="text-secondary">No safe places yet. Your parents can add places like Home and School.</div>
          ) : (
            <div className="row g-2">
              {zones.map((z) => (
                <div className="col-sm-6" key={z._id}>
                  <div className={`ct-place ${z.isActive && z.childInside ? 'is-here' : ''}`}>
                    <div className="ct-place-emoji" aria-hidden="true">{placeEmoji(z.name)}</div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-bold text-truncate">{z.name}</div>
                      <div className="small text-secondary">
                        {!z.isActive ? 'Paused' : z.childInside ? '✨ You’re here!' : `Set by ${firstName(z.parent?.name)}`}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="col-lg-5">
          <h2 className="ct-section-title">💜 My family circle</h2>
          <div className="card card-body">
            {links.parents.length === 0 ? (
              <div className="text-secondary">
                No one yet. Ask your mum or dad to add you using your email: <b>{user.email}</b>
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {links.parents.map((p) => (
                  <div className="ct-bubble" key={p.linkId}>
                    <Avatar name={p.user.name} size={58} />
                    <div className="ct-bubble-name">{firstName(p.user.name)}</div>
                    <button className="btn btn-link btn-sm p-0 text-secondary" style={{ fontSize: '0.75rem' }} onClick={() => removeParent(p)}>remove</button>
                  </div>
                ))}
              </div>
            )}
            <hr />
            <div className="d-flex align-items-center gap-2">
              <span className="fs-4">🤝</span>
              <div className="flex-grow-1 small">
                <b>{contactsCount ?? '…'}</b> helper{contactsCount === 1 ? '' : 's'} (like a teacher or aunt) also get your SOS.
              </div>
              <Link to="/contacts" className="btn btn-sm btn-soft">Manage</Link>
            </div>
          </div>

          <h2 className="ct-section-title">🔔 Recent</h2>
          <div className="card">
            <ul className="ct-timeline">
              {activity.length === 0 && <li className="ct-tl-item text-secondary">Your check-ins will show up here.</li>}
              {activity.map((a) => <AlertItem key={a._id} alert={a} showUser={false} onResolve={a.type === 'panic' ? imSafe : undefined} resolveLabel="I’m safe" />)}
            </ul>
          </div>
        </div>
      </div>

      <Modal show={sosOpen} onHide={() => !sending && setSosOpen(false)} centered contentClassName="rounded-5 border-0 overflow-hidden">
        <Modal.Header closeButton={!sending} className="bg-danger text-white border-0">
          <Modal.Title className="ct-display">🚨 Send SOS?</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <LazyLottie load={() => import('./assets/alert-animation.json')} className="ct-sos-anim" />
          <p className="mb-2 text-center">Your family and helpers will get your location <b>right away</b>.</p>
          <label htmlFor="sosMsg" className="form-label small text-secondary">Want to add a message? (optional)</label>
          <textarea id="sosMsg" className="form-control" rows={2} maxLength={500} placeholder="e.g. I’m lost near the bus stop"
            value={sosMsg} onChange={(e) => setSosMsg(e.target.value)} />
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="light" onClick={() => setSosOpen(false)} disabled={sending}>Cancel</Button>
          <Button variant="danger" size="lg" onClick={sendSOS} disabled={sending}>{sending ? 'Sending…' : 'Yes, send SOS'}</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
