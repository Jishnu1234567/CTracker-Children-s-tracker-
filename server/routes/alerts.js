import express from 'express';
import Alert from '../models/Alert.js';
import Link from '../models/Link.js';
import TrustedContact from '../models/TrustedContact.js';
import { requireAuth } from '../middleware/auth.js';
import { acceptedChildIds, canView } from '../utils/access.js';
import { isLatLng } from '../utils/validate.js';
import { notifyPanic, notifyCheckin } from '../utils/notify.js';
import { emailEnabled } from '../utils/sendEmail.js';
import { recordLocation } from './location.js';

const router = express.Router();
router.use(requireAuth);

function readCoords(body) {
  const lat = Number(body?.latitude);
  const lng = Number(body?.longitude);
  return body?.latitude != null && isLatLng(lat, lng) ? { latitude: lat, longitude: lng } : null;
}

// POST /api/alerts/panic  { latitude?, longitude?, message? }
// Location is optional so an SOS still goes out if GPS is unavailable.
// Responds immediately; emails are sent in the background so the child isn't kept waiting.
router.post('/panic', async (req, res) => {
  const message = String(req.body?.message || '').slice(0, 500);
  const coords = readCoords(req.body);

  const [alert, parents, contacts] = await Promise.all([
    Alert.create({ user: req.user._id, type: 'panic', message, ...(coords || {}) }),
    Link.countDocuments({ child: req.user._id, status: 'accepted' }),
    TrustedContact.countDocuments({ user: req.user._id }),
  ]);
  const recipients = parents + contacts;

  let note;
  if (recipients === 0) note = 'No family or helpers to email yet. Add some so they get alerted.';
  else if (!emailEnabled()) note = 'Email is not set up on the server, so no emails went out. Your family still sees it in the app.';
  else note = `Emailing ${recipients} ${recipients === 1 ? 'person' : 'people'} now.`;
  res.status(201).json({ message: 'SOS alert sent', note, alert, recipients });

  // Background work: never throws into the request.
  try {
    if (coords) await recordLocation(req.user, { ...coords, isPanic: true });
    const { sent } = await notifyPanic(req.user, { latitude: coords?.latitude ?? null, longitude: coords?.longitude ?? null, message });
    await Alert.updateOne({ _id: alert._id }, { $set: { notifiedCount: sent } });
  } catch (err) {
    console.error('SOS background task failed:', err);
  }
});

// POST /api/alerts/checkin  { message, latitude?, longitude? }
// A positive "I'm OK" / "Reached school" update. Informational, so it's created already resolved.
router.post('/checkin', async (req, res) => {
  const message = String(req.body?.message || "I'm OK").trim().slice(0, 120) || "I'm OK";
  const coords = readCoords(req.body);

  const alert = await Alert.create({
    user: req.user._id,
    type: 'checkin',
    message,
    ...(coords || {}),
    status: 'resolved',
    resolvedAt: new Date(),
  });
  res.status(201).json({ message: 'Check-in sent', alert });

  try {
    if (coords) await recordLocation(req.user, coords);
    const sent = await notifyCheckin(req.user, { latitude: coords?.latitude ?? null, longitude: coords?.longitude ?? null, message });
    if (sent) await Alert.updateOne({ _id: alert._id }, { $set: { notifiedCount: sent } });
  } catch (err) {
    console.error('Check-in background task failed:', err);
  }
});

// GET /api/alerts?status=active|resolved&type=&userId=&limit=
// Child: own alerts. Parent: alerts of linked children. Admin: everything.
router.get('/', async (req, res) => {
  const me = req.user;
  const filter = {};

  if (req.query.userId) {
    if (!(await canView(me, req.query.userId))) return res.status(403).json({ error: 'Not allowed' });
    filter.user = req.query.userId;
  } else if (me.role === 'parent') {
    filter.user = { $in: await acceptedChildIds(me._id) };
  } else if (me.role === 'child') {
    filter.user = me._id;
  }
  if (['active', 'resolved'].includes(req.query.status)) filter.status = req.query.status;
  if (['panic', 'geofence_exit', 'geofence_enter', 'checkin'].includes(req.query.type)) filter.type = req.query.type;

  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const alerts = await Alert.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'name email')
    .populate('resolvedBy', 'name')
    .populate('geofence', 'name')
    .lean();

  res.json({ alerts });
});

// PUT /api/alerts/:id/resolve
// Parents/admins can resolve any alert they can see. A child can only close their own SOS
// ("I'm safe now"); "left safe place" alerts are for the parent to acknowledge.
router.put('/:id/resolve', async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  if (!(await canView(req.user, alert.user))) return res.status(403).json({ error: 'Not allowed' });
  if (req.user.role === 'child' && alert.type !== 'panic') {
    return res.status(403).json({ error: 'Only your parent can mark this one as handled' });
  }

  if (alert.status !== 'resolved') {
    alert.status = 'resolved';
    alert.resolvedBy = req.user._id;
    alert.resolvedAt = new Date();
    await alert.save();
  }
  res.json({ message: 'Alert marked as resolved', alert });
});

export default router;
