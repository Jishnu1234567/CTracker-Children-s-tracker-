export function timeAgo(date) {
  if (!date) return 'never';
  const s = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
}

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString(undefined, { timeStyle: 'short' }) : '—');

export const fmtCoords = (lat, lng) => (lat == null ? '—' : `${lat.toFixed(5)}, ${lng.toFixed(5)}`);

export const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// "Online" = location reported in the last 5 minutes.
export const ONLINE_MS = 5 * 60 * 1000;
export const isOnline = (loc) => Boolean(loc?.updatedAt) && Date.now() - new Date(loc.updatedAt).getTime() < ONLINE_MS;

export function fmtDuration(ms) {
  if (ms <= 0) return 'expired';
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m} min left`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ${m % 60} min left`;
  return `${Math.floor(h / 24)} d ${h % 24} h left`;
}

export const ALERT_META = {
  panic: { label: 'SOS', variant: 'danger', icon: '🚨' },
  geofence_exit: { label: 'Left safe zone', variant: 'warning', icon: '⚠️' },
  geofence_enter: { label: 'Arrived', variant: 'success', icon: '✅' },
  checkin: { label: 'Check-in', variant: 'primary', icon: '👍' },
};
