import express from 'express';
import crypto from 'crypto';
import os from 'os';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { isLatLng } from '../utils/validate.js';
import { recordLocation } from './location.js';

// Background tracking through a phone app.
// A web page can't read GPS while the phone is locked, so the child installs the free
// "Traccar Client" app (Android/iOS). It keeps sending the location to /api/device/report
// in the background, identified by the child's secret device key instead of a login.
const router = express.Router();

const newKey = () => `ct-${crypto.randomBytes(9).toString('base64url')}`;

// LAN addresses of this computer, so a phone on the same Wi-Fi can reach the server.
function lanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

function serverUrls(req) {
  const port = process.env.PORT || 5000;
  const urls = [];
  if (process.env.PUBLIC_API_URL) urls.push(process.env.PUBLIC_API_URL.replace(/\/api\/?$/, '').replace(/\/$/, ''));
  lanAddresses().forEach((ip) => urls.push(`http://${ip}:${port}`));
  if (!urls.length) urls.push(`${req.protocol}://${req.get('host')}`);
  return urls;
}

// GET /api/device/setup — the child's device key + server addresses for the app settings.
router.get('/setup', requireAuth, async (req, res) => {
  if (req.user.role !== 'child') return res.status(403).json({ error: 'Background tracking is for child accounts' });
  const user = await User.findById(req.user._id).select('+deviceKey');
  if (!user.deviceKey) {
    user.deviceKey = newKey();
    await user.save();
  }
  res.json({ deviceKey: user.deviceKey, serverUrls: serverUrls(req), lastLocation: user.lastLocation });
});

// POST /api/device/setup/regenerate — new key (e.g. phone lost); the old one stops working.
router.post('/setup/regenerate', requireAuth, async (req, res) => {
  if (req.user.role !== 'child') return res.status(403).json({ error: 'Background tracking is for child accounts' });
  const deviceKey = newKey();
  await User.updateOne({ _id: req.user._id }, { $set: { deviceKey } });
  res.json({ message: 'New device key created. Update it in the phone app.', deviceKey });
});

// Reads a location from either Traccar Client format:
//  - OsmAnd style:  ?id=KEY&lat=..&lon=..&timestamp=..&accuracy=..&batt=..   (query or form body)
//  - JSON style:    { device_id, location: { timestamp, coords: { latitude, longitude, accuracy }, battery: { level } } }
function parseReport(req) {
  const q = { ...req.query, ...(typeof req.body === 'object' && !req.body?.location ? req.body : {}) };
  const loc = req.body?.location;

  if (loc?.coords) {
    const level = loc.battery?.level;
    return {
      key: req.body.device_id || q.id || q.deviceid,
      latitude: Number(loc.coords.latitude),
      longitude: Number(loc.coords.longitude),
      accuracy: Number(loc.coords.accuracy),
      battery: level != null ? Number(level) * (level <= 1 ? 100 : 1) : undefined,
      timestamp: loc.timestamp ? new Date(loc.timestamp) : undefined,
    };
  }

  const ts = q.timestamp;
  let timestamp;
  if (ts) timestamp = /^\d+$/.test(String(ts)) ? new Date(Number(ts) * (String(ts).length > 11 ? 1 : 1000)) : new Date(ts);
  return {
    key: q.id || q.deviceid,
    latitude: Number(q.lat),
    longitude: Number(q.lon),
    accuracy: Number(q.accuracy),
    battery: q.batt != null ? Number(q.batt) : undefined,
    timestamp,
  };
}

// GET|POST /api/device/report — called by the phone app, no login (uses the device key).
router.all('/report', async (req, res) => {
  const p = parseReport(req);
  if (!p.key) return res.status(400).send('Missing device id');
  if (!isLatLng(p.latitude, p.longitude)) return res.status(400).send('Invalid coordinates');

  const user = await User.findOne({ deviceKey: String(p.key) }).select('+deviceKey');
  if (!user || !user.isActive) return res.status(404).send('Unknown device id');

  const ts = p.timestamp && !Number.isNaN(p.timestamp.getTime()) ? p.timestamp : undefined;
  await recordLocation(user, {
    latitude: p.latitude,
    longitude: p.longitude,
    accuracy: Number.isFinite(p.accuracy) ? Math.round(p.accuracy) : undefined,
    battery: Number.isFinite(p.battery) ? Math.max(0, Math.min(100, Math.round(p.battery))) : undefined,
    source: 'device',
    timestamp: ts,
  });
  res.status(200).send('OK');
});

export default router;
