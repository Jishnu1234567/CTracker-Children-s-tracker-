import express from 'express';
import Location from '../models/Location.js';
import User from '../models/User.js';
import Geofence from '../models/Geofence.js';
import Alert from '../models/Alert.js';
import { requireAuth } from '../middleware/auth.js';
import { canView } from '../utils/access.js';
import { isLatLng } from '../utils/validate.js';
import { distanceMeters } from '../utils/geo.js';
import { notifyGeofence } from '../utils/notify.js';
import { thin } from '../utils/thin.js';

const router = express.Router();
router.use(requireAuth);

// `timestamp` lets a phone app upload points it buffered while offline; those are saved in the
// history but only become the "current" location if they are newer than what we already have.
export async function recordLocation(user, { latitude, longitude, accuracy, battery, isPanic = false, source = 'web', timestamp }) {
  const now = new Date();
  const at = timestamp && timestamp <= now ? timestamp : now;
  const lastLocation = { latitude, longitude, accuracy, battery, source, updatedAt: at };
  // updateOne (not user.save()) so a location upload never clashes with a profile edit.
  const [point, updated] = await Promise.all([
    Location.create({ user: user._id, latitude, longitude, accuracy, battery, isPanic, source, timestamp: at }),
    User.updateOne(
      { _id: user._id, $or: [{ lastLocation: null }, { 'lastLocation.updatedAt': { $lte: at } }] },
      { $set: { lastLocation } }
    ),
  ]);
  if (updated.modifiedCount) {
    user.lastLocation = lastLocation;
    if (user.role === 'child') await checkGeofences(user, latitude, longitude);
  }
  return point;
}

// Compares the new position with each of the child's safe zones and raises
// an alert when the child crosses a boundary (inside -> outside or back).
async function checkGeofences(child, latitude, longitude) {
  const fences = await Geofence.find({ child: child._id, isActive: true }).populate('parent', 'name email isActive');
  for (const fence of fences) {
    const inside = distanceMeters(latitude, longitude, fence.latitude, fence.longitude) <= fence.radius;
    const wasInside = fence.childInside;
    if (wasInside === inside) continue;

    // Atomic compare-and-set: if two uploads arrive together, only one records the transition.
    const updated = await Geofence.updateOne({ _id: fence._id, childInside: wasInside }, { $set: { childInside: inside } });
    if (!updated.modifiedCount || wasInside === null) continue; // first reading only sets the baseline

    const type = inside ? 'geofence_enter' : 'geofence_exit';
    const alert = await Alert.create({
      user: child._id,
      type,
      geofence: fence._id,
      latitude,
      longitude,
      message: `${inside ? 'Entered' : 'Left'} ${fence.name}`,
      // Arrivals are informational; departures need a parent to acknowledge them.
      status: inside ? 'resolved' : 'active',
      resolvedAt: inside ? new Date() : undefined,
    });

    // Email in the background so the child's location upload isn't slowed down by SMTP.
    if (fence.parent?.isActive) {
      notifyGeofence(fence.parent, child, fence, type, { latitude, longitude })
        .then((sent) => sent && Alert.updateOne({ _id: alert._id }, { $set: { notifiedCount: 1 } }))
        .catch((err) => console.error('Geofence email failed:', err.message));
    }
  }
}

const parseNum = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v));

// POST /api/location  { latitude, longitude, accuracy?, battery? }
router.post('/', async (req, res) => {
  const latitude = parseNum(req.body?.latitude);
  const longitude = parseNum(req.body?.longitude);
  if (!isLatLng(latitude, longitude)) return res.status(400).json({ error: 'Invalid coordinates' });

  const accuracy = parseNum(req.body?.accuracy);
  const battery = parseNum(req.body?.battery);
  const point = await recordLocation(req.user, {
    latitude,
    longitude,
    accuracy: Number.isFinite(accuracy) ? Math.round(accuracy) : undefined,
    battery: Number.isFinite(battery) ? Math.max(0, Math.min(100, Math.round(battery))) : undefined,
  });
  res.status(201).json({ message: 'Location updated', location: point });
});

// GET /api/location/history?userId=&from=&to=&limit=
// Defaults to the caller's own history for the last 24 hours.
router.get('/history', async (req, res) => {
  const userId = req.query.userId || req.user._id;
  if (!(await canView(req.user, userId))) {
    return res.status(403).json({ error: 'You cannot view this location history' });
  }

  const to = req.query.to ? new Date(req.query.to) : new Date();
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getTime() - 24 * 3600 * 1000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return res.status(400).json({ error: 'Invalid date range' });
  }
  const limit = Math.min(Math.max(Number(req.query.limit) || 500, 2), 2000);

  // Fetch the whole range (capped) and thin it, so a 7-day trail covers all 7 days
  // instead of only the most recent N points.
  const points = await Location.find({ user: userId, timestamp: { $gte: from, $lte: to } })
    .sort({ timestamp: -1 })
    .limit(20000)
    .select('latitude longitude accuracy battery isPanic source timestamp')
    .lean();

  const total = points.length;
  // SOS points are always kept so they never disappear from the trail.
  const kept = thin(points, limit);
  const keptIds = new Set(kept.map((p) => String(p._id)));
  points.forEach((p) => { if (p.isPanic && !keptIds.has(String(p._id))) kept.push(p); });
  kept.sort((a, b) => b.timestamp - a.timestamp);

  res.json({ from, to, total, count: kept.length, points: kept });
});

// GET /api/location/latest/:userId
router.get('/latest/:userId', async (req, res) => {
  if (!(await canView(req.user, req.params.userId))) {
    return res.status(403).json({ error: 'You cannot view this location' });
  }
  const user = await User.findById(req.params.userId).select('name email phone role lastLocation').lean();
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { _id: user._id, name: user.name, email: user.email, phone: user.phone }, lastLocation: user.lastLocation });
});

// DELETE /api/location/history  — clear your own history
router.delete('/history', async (req, res) => {
  const { deletedCount } = await Location.deleteMany({ user: req.user._id });
  res.json({ message: `Deleted ${deletedCount} location records` });
});

export default router;
