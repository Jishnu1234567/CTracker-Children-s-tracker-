import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaBatteryHalf, FaTrash } from 'react-icons/fa';
import api, { errMsg } from '../lib/api';
import usePolling from '../hooks/usePolling';
import MapView from '../components/MapView';
import AlertItem from '../components/AlertItem';
import Loader from '../components/Loader';
import Avatar from '../components/Avatar';
import { RangePicker, ReplayBar } from '../components/TrailControls';
import { rangeFor, todayStr, viewLabel } from '../lib/trail';
import { firstName, placeEmoji } from '../lib/fun';
import { fmtCoords, fmtDateTime, fmtTime, isOnline, mapsUrl, timeAgo } from '../lib/format';

const EMPTY_DRAFT = { name: '', radius: 200, lat: null, lng: null };

export default function ChildDetail() {
  const { id } = useParams();
  const [child, setChild] = useState(null);
  const [notAllowed, setNotAllowed] = useState('');
  const [view, setView] = useState({ mode: 'today', day: todayStr(), fromTime: '00:00', toTime: '23:59' });
  const [replay, setReplay] = useState(null); // { idx, playing, speed } while replaying
  const replayRef = useRef(null);
  useEffect(() => { replayRef.current = replay; }, [replay]);
  const [points, setPoints] = useState([]);
  const [zones, setZones] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [draft, setDraft] = useState(null); // safe zone being created
  const [saving, setSaving] = useState(false);

  const loadLive = async () => {
    try {
      const [latest, al] = await Promise.all([
        api.get(`/location/latest/${id}`),
        api.get('/alerts', { params: { userId: id, limit: 20 } }),
      ]);
      setChild(latest.data);
      setAlerts(al.data.alerts);
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404) setNotAllowed(errMsg(err));
      else toast.error(errMsg(err), { toastId: 'live' });
    }
  };
  usePolling(loadLive, 10000, [id]);

  const loadHistory = async () => {
    const { from, to } = rangeFor(view);
    if (!(from < to)) return setPoints([]);
    try {
      const res = await api.get('/location/history', {
        params: { userId: id, from: from.toISOString(), to: to.toISOString(), limit: 1000 },
      });
      // Don't swap the trail out from under a running replay.
      if (!replayRef.current) setPoints(res.data.points);
    } catch { /* shown by loadLive */ }
  };
  usePolling(loadHistory, 30000, [id, view.mode, view.day, view.fromTime, view.toTime]);

  // Changing the period resets the replay and loads the new trail immediately.
  const changeView = (v) => {
    replayRef.current = null;
    setReplay(null);
    setView(v);
  };

  // Replay ticker: moves one point forward every (300 ms / speed).
  useEffect(() => {
    if (!replay?.playing) return undefined;
    const t = setInterval(() => {
      setReplay((r) => {
        if (!r) return r;
        if (r.idx >= points.length - 1) return { ...r, playing: false };
        return { ...r, idx: r.idx + 1 };
      });
    }, 300 / replay.speed);
    return () => clearInterval(t);
  }, [replay?.playing, replay?.speed, points.length]);

  const loadZones = async () => {
    try {
      const res = await api.get('/geofences', { params: { childId: id } });
      setZones(res.data.geofences);
    } catch { /* ignore */ }
  };
  usePolling(loadZones, 30000, [id]);

  const saveZone = async (e) => {
    e.preventDefault();
    if (draft.lat == null) return toast.warning('Click on the map to place the safe zone');
    setSaving(true);
    try {
      await api.post('/geofences', { childId: id, name: draft.name, latitude: draft.lat, longitude: draft.lng, radius: Number(draft.radius) });
      toast.success(`Safe zone “${draft.name}” created`);
      setDraft(null);
      loadZones();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleZone = async (z) => {
    try {
      await api.put(`/geofences/${z._id}`, { isActive: !z.isActive });
      loadZones();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const deleteZone = async (z) => {
    if (!window.confirm(`Delete safe zone “${z.name}”?`)) return;
    try {
      await api.delete(`/geofences/${z._id}`);
      toast.info('Safe zone deleted');
      loadZones();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const resolve = async (a) => {
    try {
      await api.put(`/alerts/${a._id}/resolve`);
      toast.success('Alert resolved');
      loadLive();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const placeAtChild = () => {
    if (loc) setDraft((d) => ({ ...d, lat: loc.latitude, lng: loc.longitude }));
  };

  const loc = child?.lastLocation?.latitude != null ? child.lastLocation : null;
  const activePanic = alerts.some((a) => a.type === 'panic' && a.status === 'active');
  const hereZone = zones.find((z) => z.isActive && z.childInside);
  // Server returns newest first; the map and replay want oldest first.
  const chrono = useMemo(() => [...points].reverse(), [points]);
  const path = useMemo(() => {
    const pts = replay ? chrono.slice(0, replay.idx + 1) : chrono;
    return pts.map((p) => [p.latitude, p.longitude]);
  }, [chrono, replay]);
  const replayPoint = replay ? chrono[replay.idx] : null;

  if (notAllowed) {
    return (
      <div className="alert alert-warning">
        {notAllowed} <Link to="/dashboard">Back to dashboard</Link>
      </div>
    );
  }
  if (!child) return <Loader />;

  const markers = loc
    ? [{
        id: 'child', lat: loc.latitude, lng: loc.longitude,
        color: activePanic ? '#dc2626' : isOnline(loc) ? '#16a34a' : '#64748b',
        pulse: activePanic, text: child.user.name[0]?.toUpperCase(),
        popup: <><strong>{child.user.name}</strong><br />{timeAgo(loc.updatedAt)}</>,
      }]
    : [];
  if (draft?.lat != null) markers.push({ id: 'draft', lat: draft.lat, lng: draft.lng, color: '#f59e0b', text: '+' });
  if (replayPoint) {
    markers.push({
      id: 'replay', lat: replayPoint.latitude, lng: replayPoint.longitude, color: '#fdab3d', text: '▶', top: true,
      popup: <>{firstName(child.user.name)} was here<br />{fmtDateTime(replayPoint.timestamp)}</>,
    });
  }

  const circles = zones.map((z) => ({
    id: z._id, lat: z.latitude, lng: z.longitude, radius: z.radius,
    color: z.isActive ? '#16a34a' : '#94a3b8', dashed: !z.isActive, label: `${z.name} (${z.radius} m)`,
  }));
  if (draft?.lat != null) circles.push({ id: 'draft', lat: draft.lat, lng: draft.lng, radius: Number(draft.radius) || 50, color: '#f59e0b', dashed: true });

  return (
    <>
      <Link to="/dashboard" className="small fw-bold d-inline-flex align-items-center gap-1 mb-3"><FaArrowLeft /> Back home</Link>
      <section className={`ct-hero mb-4 ${activePanic ? 'is-danger' : ''}`}>
        <div className="d-flex flex-wrap align-items-center gap-3">
          <Avatar name={child.user.name} size={72} ring="rgba(255,255,255,0.5)" />
          <div className="flex-grow-1">
            <h1>{activePanic ? `🚨 ${firstName(child.user.name)} needs help!` : child.user.name}</h1>
            <div className="d-flex flex-wrap gap-2 mt-2">
              {loc ? (
                <span className="ct-pill">
                  {hereZone ? `${placeEmoji(hereZone.name)} At ${hereZone.name}` : isOnline(loc) ? '🚶 Out and about' : '😴 Offline'}
                  {' · '}{timeAgo(loc.updatedAt)}
                </span>
              ) : <span className="ct-pill">📵 No location yet</span>}
              {loc?.battery != null && <span className="ct-pill"><FaBatteryHalf /> {loc.battery}%</span>}
              {child.user.phone && <a className="ct-pill text-white text-decoration-none" href={`tel:${child.user.phone}`}>📞 Call</a>}
            </div>
          </div>
          {loc && (
            <a className="btn btn-light" href={mapsUrl(loc.latitude, loc.longitude)} target="_blank" rel="noreferrer">
              🧭 Get directions
            </a>
          )}
        </div>
      </section>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>🗺️ Map & journey</span>
              <RangePicker view={view} onChange={changeView} />
            </div>
            <div className="card-body">
              {draft && <div className="alert alert-warning py-2 small mb-2">Click on the map to place the centre of the new safe zone.</div>}
              <MapView height={460} markers={markers} path={path} circles={circles}
                fitKey={`${view.mode}-${view.day}-${view.fromTime}-${view.toTime}-${points.length > 0}-${zones.length}`}
                follow={replayPoint ? [replayPoint.latitude, replayPoint.longitude] : undefined}
                startLabel={chrono[0] ? `Start · ${fmtDateTime(chrono[0].timestamp)}` : 'Start'}
                onMapClick={draft ? (ll) => setDraft((d) => ({ ...d, lat: ll.lat, lng: ll.lng })) : undefined}
                cursor={draft ? 'crosshair' : undefined} />
              <div className="d-flex flex-wrap align-items-center gap-3 small text-secondary mt-2">
                <span className="ct-trail-legend"><span className="ct-trail-swatch" /> Start → latest</span>
                <span>{points.length ? `${points.length} points · ${viewLabel(view)}` : `No movement ${viewLabel(view)}`}</span>
                {loc && <span>Now: {fmtCoords(loc.latitude, loc.longitude)}{loc.accuracy != null && ` (±${loc.accuracy} m)`}{loc.source === 'device' && ' · 📱 phone app'}</span>}
              </div>
              <ReplayBar points={chrono} replay={replay} onChange={setReplay} />
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card mb-4">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <span>🛡️ Safe places</span>
              {!draft && <button className="btn btn-sm btn-primary" onClick={() => setDraft(EMPTY_DRAFT)}>+ Add</button>}
            </div>
            {draft && (
              <form className="card-body border-bottom" onSubmit={saveZone}>
                <input className="form-control form-control-sm mb-2" placeholder="Name (e.g. Home, School)" required maxLength={60}
                  value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                <label className="form-label small mb-0" htmlFor="radius">Radius: {draft.radius} m</label>
                <input id="radius" type="range" className="form-range" min={50} max={2000} step={50}
                  value={draft.radius} onChange={(e) => setDraft({ ...draft, radius: e.target.value })} />
                <div className="small text-secondary mb-2">
                  {draft.lat != null ? `Centre: ${fmtCoords(draft.lat, draft.lng)}` : 'No centre yet: click the map'}
                  {loc && <> · <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={placeAtChild}>use child’s current spot</button></>}
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-sm btn-success" disabled={saving}>{saving ? 'Saving…' : 'Save zone'}</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
                </div>
              </form>
            )}
            <ul className="list-group list-group-flush">
              {zones.length === 0 && !draft && (
                <li className="list-group-item small text-secondary">
                  No safe places yet. Add Home 🏠 or School 🏫 to know when {firstName(child.user.name)} arrives or leaves.
                </li>
              )}
              {zones.map((z) => (
                <li key={z._id} className="list-group-item d-flex align-items-center gap-2">
                  <div className="ct-place-emoji" style={{ width: 40, height: 40, fontSize: '1.3rem' }} aria-hidden="true">{placeEmoji(z.name)}</div>
                  <div className="flex-grow-1 min-w-0">
                    <div className="fw-bold text-truncate">{z.name}</div>
                    <div className="small text-secondary">
                      {z.radius} m · {!z.isActive ? 'paused' : z.childInside == null ? 'checking…' : z.childInside ? '✨ here now' : 'not here'}
                    </div>
                  </div>
                  <div className="form-check form-switch mb-0" title={z.isActive ? 'Pause alerts' : 'Resume alerts'}>
                    <input className="form-check-input" type="checkbox" role="switch" checked={z.isActive} onChange={() => toggleZone(z)}
                      aria-label={`Alerts for ${z.name}`} />
                  </div>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => deleteZone(z)} aria-label={`Delete ${z.name}`}><FaTrash /></button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <div className="card-header">🔔 Activity</div>
            <ul className="ct-timeline" style={{ maxHeight: 380, overflowY: 'auto' }}>
              {alerts.length === 0 && <li className="ct-tl-item small text-secondary">Nothing yet.</li>}
              {alerts.map((a) => <AlertItem key={a._id} alert={a} onResolve={resolve} resolveLabel="Handled" />)}
            </ul>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="card-header bg-white fw-semibold">Location history ({viewLabel(view)})</div>
        <div className="table-responsive" style={{ maxHeight: 360 }}>
          <table className="table table-sm table-hover mb-0 align-middle">
            <thead className="table-light sticky-top">
              <tr><th>Time</th><th>Coordinates</th><th>Accuracy</th><th>Battery</th><th></th></tr>
            </thead>
            <tbody>
              {points.length === 0 && <tr><td colSpan={5} className="text-secondary text-center py-3">No location updates in this period.</td></tr>}
              {points.slice(0, 100).map((p) => (
                <tr key={p._id} className={`${p.isPanic ? 'table-danger' : ''} ${replayPoint?._id === p._id ? 'table-warning' : ''}`}>
                  <td title={fmtDateTime(p.timestamp)}>{['1h', 'today'].includes(view.mode) ? fmtTime(p.timestamp) : fmtDateTime(p.timestamp)} {p.isPanic && '🚨'} {p.source === 'device' && <span title="From the phone app">📱</span>}</td>
                  <td>{fmtCoords(p.latitude, p.longitude)}</td>
                  <td>{p.accuracy != null ? `±${p.accuracy} m` : '—'}</td>
                  <td>{p.battery != null ? `${p.battery}%` : '—'}</td>
                  <td><a href={mapsUrl(p.latitude, p.longitude)} target="_blank" rel="noreferrer" className="small">Map</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {points.length > 100 && <div className="card-footer small text-secondary">Showing latest 100 of {points.length} points (all are drawn on the map).</div>}
      </div>
    </>
  );
}
