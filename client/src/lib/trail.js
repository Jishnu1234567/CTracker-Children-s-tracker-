export const QUICK_RANGES = [
  { key: '1h', label: 'Last hour' },
  { key: 'today', label: 'Today' },
  { key: '24h', label: '24 h' },
  { key: '7d', label: '7 days' },
];

export const todayStr = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

// Turns the selected view into a { from, to } time window.
export function rangeFor(view) {
  const now = new Date();
  switch (view.mode) {
    case '1h': return { from: new Date(now - 3600e3), to: now };
    case 'today': {
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      return { from, to: now };
    }
    case '7d': return { from: new Date(now - 7 * 864e5), to: now };
    case 'day': {
      const from = new Date(`${view.day}T${view.fromTime || '00:00'}:00`);
      const to = new Date(`${view.day}T${view.toTime || '23:59'}:59`);
      return { from, to: to > now ? now : to };
    }
    default: return { from: new Date(now - 864e5), to: now };
  }
}

export function viewLabel(view) {
  if (view.mode === 'day') {
    const d = new Date(`${view.day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    return `${d}, ${view.fromTime}–${view.toTime}`;
  }
  return { '1h': 'last hour', today: 'today', '24h': 'last 24 hours', '7d': 'last 7 days' }[view.mode];
}
