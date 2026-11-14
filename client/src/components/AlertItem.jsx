import { ALERT_META, fmtDateTime, mapsUrl, timeAgo } from '../lib/format';
import { firstName } from '../lib/fun';

// Builds a plain-language sentence, e.g. "Aarav left Home" or "Aarav checked in: Reached school".
function sentence(alert, who) {
  const name = who ? firstName(alert.user?.name) : 'You';
  const zone = alert.geofence?.name || alert.message?.replace(/^(Left|Entered)\s+/, '');
  switch (alert.type) {
    case 'panic': return `${name} pressed SOS`;
    case 'geofence_exit': return `${name} left ${zone}`;
    case 'geofence_enter': return `${name} arrived at ${zone}`;
    case 'checkin': return `${name} checked in`;
    default: return alert.message;
  }
}

// One item in the activity timeline (dashboards and the Activity page).
export default function AlertItem({ alert, onResolve, showUser = true, resolveLabel = 'Mark resolved' }) {
  const meta = ALERT_META[alert.type] || { label: alert.type, variant: 'secondary', icon: '•' };
  const active = alert.status === 'active';
  const urgent = active && alert.type === 'panic';
  const showMessage = alert.message && (alert.type === 'panic' || alert.type === 'checkin');

  return (
    <li className={`ct-tl-item ${urgent ? 'is-urgent' : ''}`}>
      <div className={`ct-tl-icon ${meta.variant}`} aria-hidden="true">{meta.icon}</div>
      <div className="flex-grow-1 min-w-0">
        <div className="ct-tl-title">
          {sentence(alert, showUser)}
          {active && <span className={`badge ms-2 ${urgent ? 'text-bg-danger' : 'text-bg-warning'}`}>Needs attention</span>}
        </div>
        {showMessage && <div className="mt-1">“{alert.message}”</div>}
        <div className="ct-tl-meta mt-1">
          <span title={fmtDateTime(alert.createdAt)}>{timeAgo(alert.createdAt)}</span>
          {alert.latitude != null && (
            <> · <a href={mapsUrl(alert.latitude, alert.longitude)} target="_blank" rel="noreferrer">📍 See on map</a></>
          )}
          {!active && alert.resolvedBy && alert.type !== 'checkin' && <> · handled by {firstName(alert.resolvedBy.name)} ✔</>}
        </div>
      </div>
      {active && onResolve && (
        <button className={`btn btn-sm align-self-center ${urgent ? 'btn-danger' : 'btn-soft'}`} onClick={() => onResolve(alert)}>
          {resolveLabel}
        </button>
      )}
    </li>
  );
}
