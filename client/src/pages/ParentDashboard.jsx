import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import { useAuth } from '../context/auth-context';
import usePolling from '../hooks/usePolling';
import MapView from '../components/MapView';
import AlertItem from '../components/AlertItem';
import Avatar from '../components/Avatar';
import Loader from '../components/Loader';
import { isOnline, timeAgo } from '../lib/format';
import { avatarColor, childStatus, firstName, greeting } from '../lib/fun';
import mapArt from './assets/Location tracking-bro.svg';
import peoplesImg from './assets/peoples.png';
import alertImg from './assets/alert-bg.jpg';

function Battery({ level }) {
  if (level == null) return null;
  const tone = level <= 15 ? 'low' : level <= 40 ? 'mid' : 'ok';
  return (
    <div className="ct-batt" title={`Battery ${level}%`}>
      <div className="ct-batt-bar"><span className={tone} style={{ width: `${level}%` }} /></div>
      <span className="small fw-bold">{level <= 15 ? '🪫' : '🔋'} {level}%</span>
    </div>
  );
}

function KidCard({ child, onRemove }) {
  const s = childStatus(child);
  const pending = child.status === 'pending';
  const online = isOnline(child.user.lastLocation);
  const color = avatarColor(child.user.name);

  return (
    <div className={`ct-kid2 ${child.hasPanic ? 'is-danger' : ''} ${pending ? 'is-pending' : ''}`}>
      <div className="ct-kid2-band" style={{ background: child.hasPanic ? undefined : `linear-gradient(135deg, ${color}, ${color}bb)` }}>
        <button className="ct-kid2-x" onClick={() => onRemove(child)}
          title={pending ? 'Cancel request' : 'Unlink'} aria-label={`Remove ${child.user.name}`}>✕</button>
      </div>
      <div className="ct-kid2-body">
        <div className="ct-kid2-avatar">
          <Avatar name={child.user.name} size={76} ring="#fff" />
          {online && !pending && <span className="ct-online-dot" title="Online" />}
        </div>
        <div className="ct-kid-name text-center mt-2">{child.user.name}</div>
        <div className="text-center small text-secondary mb-3">{pending ? child.user.email : online ? `🟢 Online now${child.user.lastLocation?.source === 'device' ? ' · 📱 phone app' : ''}` : 'Offline'}</div>

        <div className={`ct-status ${s.tone} w-100 justify-content-center mb-3`}>
          <span aria-hidden="true">{s.icon}</span> {s.text}
        </div>

        {!pending && <Battery level={child.user.lastLocation?.battery} />}

        {!pending && (
          <div className="d-flex gap-2 mt-3">
            <Link to={`/child/${child.user._id}`} className={`btn flex-grow-1 ${child.hasPanic ? 'btn-danger' : 'btn-primary'}`}>
              {child.hasPanic ? '🚨 Find them now' : '🗺️ See on map'}
            </Link>
            {child.user.phone && (
              <a href={`tel:${child.user.phone}`} className="btn btn-soft" aria-label={`Call ${child.user.name}`}>📞</a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ParentDashboard() {
  const { user } = useAuth();
  const [children, setChildren] = useState(null);
  const [activity, setActivity] = useState([]);
  const [email, setEmail] = useState('');
  const [adding, setAdding] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = async () => {
    try {
      const [linksRes, alertsRes] = await Promise.all([api.get('/links'), api.get('/alerts', { params: { limit: 8 } })]);
      setChildren(linksRes.data.children);
      setActivity(alertsRes.data.alerts);
      setLoadError('');
    } catch (err) {
      setLoadError(errMsg(err, 'Could not load your family'));
      setChildren((c) => c || []);
    }
  };
  usePolling(load, 10000);

  const addChild = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await api.post('/links', { email });
      toast.success(res.data.message);
      setEmail('');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setAdding(false);
    }
  };

  const removeChild = async (c) => {
    const msg = c.status === 'pending'
      ? `Cancel the request to ${c.user.name}?`
      : `Unlink ${c.user.name}? You will stop seeing their location and their safe places will be deleted.`;
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/links/${c.linkId}`);
      toast.info('Removed');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const resolve = async (a) => {
    try {
      await api.put(`/alerts/${a._id}/resolve`);
      toast.success('Marked as handled');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (!children) return <Loader text="Finding your family…" />;

  const linked = children.filter((c) => c.status === 'accepted');
  const sos = linked.filter((c) => c.hasPanic);
  const needAttention = linked.filter((c) => c.activeAlerts > 0 && !c.hasPanic);
  const located = linked.filter((c) => c.user.lastLocation?.latitude != null);
  const onlineCount = linked.filter((c) => isOnline(c.user.lastLocation)).length;
  const atSafePlace = linked.filter((c) => c.zonesInside?.length).length;
  const today = new Date().toDateString();
  const checkinsToday = activity.filter((a) => a.type === 'checkin' && new Date(a.createdAt).toDateString() === today).length;
  const g = greeting();

  let hero;
  if (sos.length) {
    hero = { cls: 'is-danger', art: alertImg, title: `${sos.map((c) => firstName(c.user.name)).join(' & ')} needs help!`, sub: 'An SOS was sent. Tap their card below to see exactly where they are.' };
  } else if (!linked.length) {
    hero = { cls: '', art: peoplesImg, title: `${g.text}, ${firstName(user.name)}! ${g.emoji}`, sub: 'Let’s add your first child so you can keep them safe.' };
  } else if (needAttention.length) {
    hero = { cls: 'is-warn', art: peoplesImg, title: `${g.text}, ${firstName(user.name)}! ${g.emoji}`, sub: `⚠️ ${needAttention.map((c) => firstName(c.user.name)).join(' & ')} left a safe place. Take a look below.` };
  } else {
    hero = { cls: 'is-good', art: peoplesImg, title: `${g.text}, ${firstName(user.name)}! ${g.emoji}`, sub: linked.length === 1 ? `${firstName(linked[0].user.name)} is safe 💚` : `All ${linked.length} kids are safe 💚` };
  }

  const markers = located.map((c) => ({
    id: c.user._id,
    lat: c.user.lastLocation.latitude,
    lng: c.user.lastLocation.longitude,
    color: c.hasPanic ? '#e63946' : avatarColor(c.user.name),
    pulse: c.hasPanic,
    text: c.user.name[0]?.toUpperCase(),
    popup: (
      <div>
        <strong>{c.user.name}</strong><br />
        {timeAgo(c.user.lastLocation.updatedAt)}<br />
        <Link to={`/child/${c.user._id}`}>Open →</Link>
      </div>
    ),
  }));

  return (
    <>
      <section className={`ct-hero ct-hero-art-wrap ${hero.cls} mb-4 ct-fade-up`}>
        <div className="row align-items-center g-3 position-relative" style={{ zIndex: 1 }}>
          <div className="col-md-8">
            <h1>{sos.length ? '🚨 ' : ''}{hero.title}</h1>
            <p className="ct-hero-sub mb-3 mt-1">{hero.sub}</p>
            <div className="d-flex flex-wrap gap-2">
              <span className="ct-pill">👨‍👩‍👧 {linked.length} {linked.length === 1 ? 'child' : 'children'}</span>
              <span className="ct-pill">🟢 {onlineCount} online</span>
              {sos.length > 0 && <Link to="/alerts" className="ct-pill text-white text-decoration-none">🔔 Open activity →</Link>}
            </div>
          </div>
          <div className="col-md-4 d-none d-md-block text-end">
            <img src={hero.art} alt="" className={`ct-hero-img ${sos.length ? 'round' : ''}`} />
          </div>
        </div>
      </section>

      {loadError && <div className="alert alert-warning rounded-4">{loadError}</div>}

      <div className="row g-3 mb-2">
        {[
          { emoji: '👧', label: 'Kids linked', value: linked.length, tint: 'violet' },
          { emoji: '📡', label: 'Sharing now', value: onlineCount, tint: 'mint' },
          { emoji: '🏫', label: 'At a safe place', value: atSafePlace, tint: 'sky' },
          { emoji: '👍', label: 'Check-ins today', value: checkinsToday, tint: 'sun' },
        ].map((s) => (
          <div className="col-6 col-lg-3" key={s.label}>
            <div className={`ct-mini tint-${s.tint}`}>
              <div className="ct-mini-ico" aria-hidden="true">{s.emoji}</div>
              <div>
                <div className="ct-mini-val">{s.value}</div>
                <div className="ct-mini-label">{s.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="ct-section-title">👨‍👩‍👧‍👦 My kids</h2>
      <div className="row g-3">
        {children.map((c) => (
          <div className="col-sm-6 col-lg-4" key={c.linkId}>
            <KidCard child={c} onRemove={removeChild} />
          </div>
        ))}
        <div className="col-sm-6 col-lg-4">
          <form className="ct-add-kid" onSubmit={addChild}>
            <img src={peoplesImg} alt="" className="ct-add-kid-img" />
            <div className="ct-kid-name mb-1 text-center">Add a child</div>
            <p className="small text-secondary mb-2 text-center">They register a <b>Kid</b> account, then you send a request to their email.</p>
            <input type="email" className="form-control mb-2" placeholder="child@email.com" required
              value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Child’s email" />
            <button className="btn btn-primary" disabled={adding || !email}>{adding ? 'Sending…' : 'Send request 💌'}</button>
          </form>
        </div>
      </div>

      <div className="row g-4 mt-1">
        <div className="col-lg-7">
          <h2 className="ct-section-title">🗺️ Where everyone is</h2>
          <div className="card p-2">
            {markers.length ? (
              <MapView markers={markers} height={400} fitKey={markers.length} />
            ) : (
              <div className="ct-empty">
                <img src={mapArt} alt="" />
                <div>The map lights up when your child turns on <b>Share my location</b>.</div>
              </div>
            )}
          </div>
        </div>
        <div className="col-lg-5">
          <h2 className="ct-section-title">🔔 What’s new <Link to="/alerts" className="small fw-bold ms-auto" style={{ fontFamily: 'Nunito' }}>See all</Link></h2>
          <div className="card">
            <ul className="ct-timeline">
              {activity.length === 0 && (
                <li className="ct-tl-item text-secondary">Nothing yet. Check-ins, safe-place alerts and SOS will show up here.</li>
              )}
              {activity.map((a) => <AlertItem key={a._id} alert={a} onResolve={resolve} resolveLabel="Handled" />)}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
