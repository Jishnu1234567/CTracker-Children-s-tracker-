import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../lib/api';
import { useAuth } from '../context/auth-context';
import usePolling from '../hooks/usePolling';
import AlertItem from '../components/AlertItem';
import Loader from '../components/Loader';
import { fmtDateTime, timeAgo } from '../lib/format';

function StatTile({ label, value, sub, tone }) {
  return (
    <div className="col-6 col-md-4 col-xl-2">
      <div className="card ct-stat h-100">
        <div className="card-body">
          <div className="small text-secondary">{label}</div>
          <div className={`fs-3 fw-bold ${tone || ''}`}>{value}</div>
          {sub && <div className="small text-secondary">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

// Single-series bar chart of alerts per day for the last 7 days.
function AlertsChart({ data }) {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 864e5);
    const key = d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
    days.push({ key, label: d.toLocaleDateString(undefined, { weekday: 'short' }), count: data.find((x) => x._id === key)?.count || 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="ct-bars" role="img" aria-label={`Alerts per day: ${days.map((d) => `${d.label} ${d.count}`).join(', ')}`}>
      {days.map((d) => (
        <div key={d.key} className="ct-bar-col" title={`${d.key}: ${d.count} alert(s)`}>
          <div className="ct-bar-value">{d.count || ''}</div>
          <div className="ct-bar" style={{ height: `${(d.count / max) * 100}%` }} />
          <div className="ct-bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const { user: me } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');

  const loadStats = async () => {
    try {
      const [s, a] = await Promise.all([api.get('/admin/stats', { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }), api.get('/alerts', { params: { limit: 8 } })]);
      setStats(s.data);
      setAlerts(a.data.alerts);
    } catch (err) {
      toast.error(errMsg(err), { toastId: 'admin' });
    }
  };
  usePolling(loadStats, 30000);

  const loadUsers = async () => {
    try {
      const res = await api.get('/admin/users', { params: { search: search || undefined, role: role || undefined } });
      setUsers(res.data.users);
    } catch (err) {
      toast.error(errMsg(err), { toastId: 'admin-users' });
      setUsers((u) => u || []);
    }
  };
  useEffect(() => {
    const t = setTimeout(loadUsers, 300); // debounce search typing
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, role]);

  const patch = async (u, body, msg) => {
    try {
      await api.patch(`/admin/users/${u._id}`, body);
      toast.success(msg);
      loadUsers();
      loadStats();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const changeRole = (u, newRole) => {
    if (newRole === u.role) return;
    if (!window.confirm(`Change ${u.name} to ${newRole}? Their parent/child links and safe zones will be removed.`)) return;
    patch(u, { role: newRole }, 'Role updated');
  };

  const remove = async (u) => {
    if (!window.confirm(`Permanently delete ${u.email} and ALL their data?`)) return;
    try {
      const res = await api.delete(`/admin/users/${u._id}`);
      toast.success(res.data.message);
      loadUsers();
      loadStats();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const resolve = async (a) => {
    try {
      await api.put(`/alerts/${a._id}/resolve`);
      loadStats();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (!stats) return <Loader />;

  return (
    <>
      <h1 className="h3 mb-3">Admin dashboard</h1>

      <div className="row g-3 mb-4">
        <StatTile label="Total users" value={stats.users.total} sub={`${stats.users.disabled} disabled`} />
        <StatTile label="Parents" value={stats.users.parents} />
        <StatTile label="Children" value={stats.users.children} sub={`${stats.links} active links`} />
        <StatTile label="Location updates" value={stats.locations} sub={`${stats.locations24h} in 24 h`} />
        <StatTile label="Active alerts" value={stats.activeAlerts} sub={`${stats.alerts24h} in 24 h`} tone={stats.activeAlerts ? 'text-danger' : ''} />
        <StatTile label="Safe zones" value={stats.geofences} />
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-header bg-white fw-semibold">Alerts per day (last 7 days)</div>
            <div className="card-body"><AlertsChart data={stats.alertsByDay} /></div>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="card h-100">
            <div className="card-header bg-white fw-semibold">Latest alerts</div>
            <ul className="ct-timeline" style={{ maxHeight: 300, overflowY: 'auto' }}>
              {alerts.length === 0 && <li className="ct-tl-item text-secondary">No alerts yet.</li>}
              {alerts.map((a) => <AlertItem key={a._id} alert={a} onResolve={resolve} resolveLabel="Resolve" />)}
            </ul>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header bg-white d-flex flex-wrap gap-2 align-items-center">
          <span className="fw-semibold me-auto">Users</span>
          <input className="form-control form-control-sm" style={{ maxWidth: 240 }} placeholder="Search name or email"
            value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
          <select className="form-select form-select-sm w-auto" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter role">
            <option value="">All roles</option>
            <option value="parent">Parents</option>
            <option value="child">Children</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        {!users ? <Loader /> : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Last location</th><th>Last login</th><th>Joined</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {users.length === 0 && <tr><td colSpan={8} className="text-center text-secondary py-3">No users match.</td></tr>}
                {users.map((u) => {
                  const self = u._id === me._id;
                  return (
                    <tr key={u._id} className={u.isActive ? '' : 'table-secondary'}>
                      <td className="fw-semibold">{u.name}{self && <span className="badge text-bg-info ms-1">You</span>}</td>
                      <td className="small">{u.email}</td>
                      <td>
                        <select className="form-select form-select-sm w-auto" value={u.role} disabled={self}
                          onChange={(e) => changeRole(u, e.target.value)} aria-label={`Role of ${u.name}`}>
                          <option value="parent">parent</option>
                          <option value="child">child</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="small">{u.lastLocation?.updatedAt ? timeAgo(u.lastLocation.updatedAt) : '—'}</td>
                      <td className="small">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : '—'}</td>
                      <td className="small">{fmtDateTime(u.createdAt)}</td>
                      <td>{u.isActive ? <span className="badge text-bg-success">Active</span> : <span className="badge text-bg-secondary">Disabled</span>}</td>
                      <td className="text-end text-nowrap">
                        {!self && (
                          <>
                            <button className="btn btn-sm btn-outline-secondary me-1"
                              onClick={() => patch(u, { isActive: !u.isActive }, u.isActive ? 'User disabled' : 'User enabled')}>
                              {u.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => remove(u)}>Delete</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
