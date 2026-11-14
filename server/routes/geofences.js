import express from 'express';
import Geofence from '../models/Geofence.js';
import { requireAuth } from '../middleware/auth.js';
import { canView } from '../utils/access.js';
import { isLatLng } from '../utils/validate.js';
import { distanceMeters } from '../utils/geo.js';
import User from '../models/User.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/geofences?childId=
// Parent: zones they created for that child. Child: all zones set for them.
router.get('/', async (req, res) => {
  const me = req.user;
  let filter;
  if (me.role === 'child') filter = { child: me._id };
  else {
    if (!req.query.childId) return res.status(400).json({ error: 'childId is required' });
    if (!(await canView(me, req.query.childId))) return res.status(403).json({ error: 'Not allowed' });
    filter = me.role === 'admin' ? { child: req.query.childId } : { child: req.query.childId, parent: me._id };
  }
  const geofences = await Geofence.find(filter).sort({ createdAt: 1 }).populate('parent', 'name');
  res.json({ geofences });
});

function readFence(body) {
  const latitude = Number(body?.latitude);
  const longitude = Number(body?.longitude);
  const radius = Math.round(Number(body?.radius));
  const name = String(body?.name || '').trim();
  if (!name) return { error: 'Give the safe zone a name (e.g. Home, School)' };
  if (!isLatLng(latitude, longitude)) return { error: 'Pick a location on the map' };
  if (!(radius >= 50 && radius <= 10000)) return { error: 'Radius must be between 50 m and 10 km' };
  return { name, latitude, longitude, radius };
}

// Work out the current inside/outside state so the first move doesn't trigger a false alert.
async function initialInside(childId, fence) {
  const child = await User.findById(childId).select('lastLocation');
  const loc = child?.lastLocation;
  if (loc?.latitude == null) return null;
  return distanceMeters(loc.latitude, loc.longitude, fence.latitude, fence.longitude) <= fence.radius;
}

// POST /api/geofences  { childId, name, latitude, longitude, radius }
router.post('/', async (req, res) => {
  if (req.user.role !== 'parent') return res.status(403).json({ error: 'Only parents can create safe zones' });
  const { childId } = req.body || {};
  if (!childId || String(childId) === String(req.user._id) || !(await canView(req.user, childId))) {
    return res.status(403).json({ error: 'You can only create safe zones for your linked children' });
  }
  const data = readFence(req.body);
  if (data.error) return res.status(400).json({ error: data.error });

  const geofence = await Geofence.create({
    ...data,
    parent: req.user._id,
    child: childId,
    childInside: await initialInside(childId, data),
  });
  res.status(201).json({ message: 'Safe zone created', geofence });
});

// PUT /api/geofences/:id  { name?, latitude?, longitude?, radius?, isActive? }
router.put('/:id', async (req, res) => {
  const fence = await Geofence.findOne({ _id: req.params.id, parent: req.user._id });
  if (!fence) return res.status(404).json({ error: 'Safe zone not found' });

  const data = readFence({ ...fence.toObject(), ...req.body });
  if (data.error) return res.status(400).json({ error: data.error });
  const moved = data.latitude !== fence.latitude || data.longitude !== fence.longitude || data.radius !== fence.radius;

  Object.assign(fence, data);
  if (typeof req.body?.isActive === 'boolean') fence.isActive = req.body.isActive;
  if (moved) fence.childInside = await initialInside(fence.child, data);
  await fence.save();
  res.json({ message: 'Safe zone updated', geofence: fence });
});

// DELETE /api/geofences/:id
router.delete('/:id', async (req, res) => {
  const fence = await Geofence.findOneAndDelete({ _id: req.params.id, parent: req.user._id });
  if (!fence) return res.status(404).json({ error: 'Safe zone not found' });
  res.json({ message: 'Safe zone deleted' });
});

export default router;
