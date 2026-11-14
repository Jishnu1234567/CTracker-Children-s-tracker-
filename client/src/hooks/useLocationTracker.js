import { useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../lib/api';

const MIN_INTERVAL_MS = 15000; // never send more often than this
const HEARTBEAT_MS = 60000; // send at least this often even when standing still
const MIN_MOVE_M = 20; // ...or as soon as the device moved this far

function metersBetween(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function readBattery() {
  try {
    if (!navigator.getBattery) return undefined;
    const b = await navigator.getBattery();
    return Math.round(b.level * 100);
  } catch {
    return undefined;
  }
}

const GEO_ERRORS = {
  1: 'Location permission was denied. Allow location access for this site in your browser settings.',
  2: 'Your position could not be determined. Check that location services are on.',
  3: 'Getting your location timed out. Retrying…',
};

// Watches the device position while `enabled` and uploads it to the server.
export default function useLocationTracker(enabled) {
  const [position, setPosition] = useState(null);
  const [error, setError] = useState('');
  const [lastSentAt, setLastSentAt] = useState(null);
  const lastSent = useRef(null);
  const latest = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    if (!navigator.geolocation) {
      setError('This browser does not support location tracking.');
      return undefined;
    }

    let stopped = false;
    lastSent.current = null;

    const send = async (pos, force = false) => {
      const now = Date.now();
      const prev = lastSent.current;
      if (!force && prev) {
        const elapsed = now - prev.time;
        const moved = metersBetween(prev, pos);
        if (elapsed < MIN_INTERVAL_MS) return;
        if (moved < MIN_MOVE_M && elapsed < HEARTBEAT_MS) return;
      }
      lastSent.current = { ...pos, time: now };
      try {
        await api.post('/location', { ...pos, battery: await readBattery() });
        if (!stopped) { setLastSentAt(new Date()); setError(''); }
      } catch (err) {
        lastSent.current = prev; // retry on next fix
        if (!stopped) setError(errMsg(err, 'Could not upload your location'));
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const pos = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        latest.current = pos;
        setPosition(pos);
        send(pos);
      },
      (e) => setError(GEO_ERRORS[e.code] || 'Location error'),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 }
    );

    // watchPosition only fires on movement on some devices; this keeps "last seen" fresh.
    const heartbeat = setInterval(() => { if (latest.current) send(latest.current); }, HEARTBEAT_MS);

    return () => {
      stopped = true;
      navigator.geolocation.clearWatch(watchId);
      clearInterval(heartbeat);
    };
  }, [enabled]);

  return { position, error, lastSentAt };
}

// One-shot position read (used for SOS). Resolves null instead of rejecting.
export function getCurrentPosition(timeout = 8000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout, maximumAge: 10000 }
    );
  });
}
