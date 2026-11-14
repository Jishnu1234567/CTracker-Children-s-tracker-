import { useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import { useAuth } from '../context/auth-context';
import usePolling from '../hooks/usePolling';
import AlertItem from '../components/AlertItem';
import Loader from '../components/Loader';
import alertImg from './assets/alert-bg.jpg';

const TABS = [
  { key: '', label: '🌈 Everything' },
  { key: 'active', label: '⚠️ Needs attention' },
  { key: 'resolved', label: '✔ Handled' },
];
const TYPES = [
  { key: '', label: 'All kinds' },
  { key: 'checkin', label: '👍 Check-ins' },
  { key: 'panic', label: '🚨 SOS' },
  { key: 'geofence_exit', label: '⚠️ Left a place' },
  { key: 'geofence_enter', label: '✅ Arrived' },
];

export default function Alerts() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [alerts, setAlerts] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/alerts', { params: { status: status || undefined, limit: 200 } });
      setAlerts(res.data.alerts);
    } catch (err) {
      toast.error(errMsg(err), { toastId: 'alerts' });
      setAlerts((a) => a || []);
    }
  };
  usePolling(load, 15000, [status]);

  const resolve = async (a) => {
    try {
      await api.put(`/alerts/${a._id}/resolve`);
      toast.success('Marked as handled');
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const shown = (alerts || []).filter((a) => !type || a.type === type);
  const isChild = user.role === 'child';

  return (
    <>
      <div className="ct-page-head mb-4">
        <img src={alertImg} alt="" className="ct-page-head-clip" />
        <div className="flex-grow-1">
          <h1 className="mb-1">{isChild ? 'My activity' : user.role === 'admin' ? 'All alerts' : 'Family activity'}</h1>
          <p className="text-secondary mb-0">
            {isChild ? 'Your check-ins, SOS alerts and safe-place visits.' : 'Check-ins, safe-place visits and SOS alerts from your kids. Updates by itself.'}
          </p>
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <ul className="nav nav-pills">
          {TABS.map((t) => (
            <li className="nav-item" key={t.key}>
              <button className={`nav-link ${status === t.key ? 'active' : ''}`} onClick={() => { setAlerts(null); setStatus(t.key); }}>
                {t.label}
              </button>
            </li>
          ))}
        </ul>
        <select className="form-select w-auto ms-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
          {TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
      </div>

      {!alerts ? <Loader /> : (
        <div className="card">
          <ul className="ct-timeline">
            {shown.length === 0 && <li className="ct-tl-item text-secondary justify-content-center py-4">Nothing here 🎉</li>}
            {shown.map((a) => (
              <AlertItem key={a._id} alert={a} showUser={!isChild} onResolve={!isChild || a.type === 'panic' ? resolve : undefined}
                resolveLabel={isChild ? 'I’m safe now' : 'Handled'} />
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
