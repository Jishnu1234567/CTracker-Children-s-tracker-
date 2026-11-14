import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [20.5937, 78.9629]; // India, used only when there is nothing to show
const TRAIL_START = [0, 184, 148]; // mint  (#00b894)
const TRAIL_END = [108, 92, 231]; // violet (#6c5ce7)

// Coloured pin built with CSS (avoids Leaflet's broken default image paths under Vite).
const pinCache = {};
function pin(color = '#4f46e5', pulse = false, text = '') {
  const key = `${color}|${pulse}|${text}`;
  if (!pinCache[key]) {
    pinCache[key] = L.divIcon({
      className: '',
      html: `<div class="ct-pin${pulse ? ' ct-pin-pulse' : ''}" style="--pin:${color}"><span>${text}</span></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -30],
    });
  }
  return pinCache[key];
}

const mix = (t) => `rgb(${TRAIL_START.map((s, i) => Math.round(s + (TRAIL_END[i] - s) * t)).join(',')})`;

// Splits a chronological path into segments coloured from mint (oldest) to violet (newest).
function gradientSegments(path, maxSegments = 24) {
  if (path.length < 2) return [];
  const n = Math.min(maxSegments, path.length - 1);
  const size = (path.length - 1) / n;
  return Array.from({ length: n }, (_, i) => {
    const a = Math.round(i * size);
    const b = Math.round((i + 1) * size);
    return { positions: path.slice(a, b + 1), color: mix(n === 1 ? 1 : i / (n - 1)) };
  });
}

function FitBounds({ points, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 15));
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
    // Only refit when the caller says so (fitKey), not on every live update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

// Keeps a moving point (replay) on screen without re-zooming.
function Follow({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position && !map.getBounds().pad(-0.15).contains(position)) map.panTo(position, { animate: true });
  }, [position, map]);
  return null;
}

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick?.(e.latlng) });
  return null;
}

/**
 * markers:  [{ id, lat, lng, color?, pulse?, text?, popup? }]
 * path:     [[lat, lng], ...] in time order (oldest first), drawn as a mint→violet trail
 * circles:  [{ id, lat, lng, radius, color?, label?, dashed? }]
 * follow:   [lat, lng] to keep in view (used by Replay)
 */
export default function MapView({
  markers = [],
  path = [],
  circles = [],
  height = 360,
  onMapClick,
  fitKey = 'init',
  className = '',
  cursor,
  follow,
  startLabel = 'Start',
}) {
  const fitPoints = useMemo(() => {
    const pts = markers.map((m) => [m.lat, m.lng]);
    path.forEach((p) => pts.push(p));
    circles.forEach((c) => pts.push([c.lat, c.lng]));
    return pts;
  }, [markers, path, circles]);

  const segments = useMemo(() => gradientSegments(path), [path]);
  const center = fitPoints[0] || DEFAULT_CENTER;

  return (
    <div className={`ct-map rounded-3 overflow-hidden border ${className}`} style={{ height, cursor }}>
      <MapContainer center={center} zoom={fitPoints.length ? 15 : 4} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <FitBounds points={fitPoints} fitKey={fitKey} />
        {follow && <Follow position={follow} />}
        {onMapClick && <ClickHandler onClick={onMapClick} />}

        {circles.map((c) => (
          <Circle key={c.id} center={[c.lat, c.lng]} radius={c.radius}
            pathOptions={{ color: c.color || '#16a34a', weight: 2, fillOpacity: 0.12, dashArray: c.dashed ? '6 6' : undefined }}>
            {c.label && <Popup>{c.label}</Popup>}
          </Circle>
        ))}

        {segments.map((s, i) => (
          <Polyline key={i} positions={s.positions} pathOptions={{ color: s.color, weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }} />
        ))}
        {path.length > 1 && (
          <CircleMarker center={path[0]} radius={7} pathOptions={{ color: '#fff', weight: 3, fillColor: '#00b894', fillOpacity: 1 }}>
            <Tooltip direction="top" offset={[0, -6]}>{startLabel}</Tooltip>
          </CircleMarker>
        )}

        {markers.map((m) => (
          <Marker key={m.id} position={[m.lat, m.lng]} icon={pin(m.color, m.pulse, m.text)} zIndexOffset={m.top ? 1000 : 0}>
            {m.popup && <Popup>{m.popup}</Popup>}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
