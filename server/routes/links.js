import express from 'express';
import Link from '../models/Link.js';
import User from '../models/User.js';
import Alert from '../models/Alert.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import Geofence from '../models/Geofence.js';
import { isEmail, normEmail, escapeHtml } from '../utils/validate.js';
import sendEmail from '../utils/sendEmail.js';

const router = express.Router();
router.use(requireAuth);

const PUBLIC_FIELDS = 'name email phone role lastLocation isActive';

// GET /api/links
// Parent: their children (accepted + pending) with live status.
// Child: their parents (accepted) and incoming pending requests.
router.get('/', async (req, res) => {
  const me = req.user;

  if (me.role === 'child') {
    const links = await Link.find({ child: me._id }).populate('parent', PUBLIC_FIELDS).sort({ createdAt: -1 });
    return res.json({
      parents: links.filter((l) => l.status === 'accepted' && l.parent).map((l) => ({ linkId: l._id, user: l.parent })),
      requests: links.filter((l) => l.status === 'pending' && l.parent).map((l) => ({ linkId: l._id, user: l.parent, createdAt: l.createdAt })),
    });
  }

  const links = await Link.find({ parent: me._id }).populate('child', PUBLIC_FIELDS).sort({ createdAt: 1 });
  const childIds = links.filter((l) => l.status === 'accepted' && l.child).map((l) => l.child._id);

  const activeCounts = await Alert.aggregate([
    { $match: { user: { $in: childIds }, status: 'active' } },
    { $group: { _id: '$user', count: { $sum: 1 }, hasPanic: { $max: { $cond: [{ $eq: ['$type', 'panic'] }, 1, 0] } } } },
  ]);
  const countMap = Object.fromEntries(activeCounts.map((c) => [String(c._id), c]));

  // Which of my safe zones each child is currently inside, e.g. "At School".
  const insideZones = await Geofence.find({ parent: me._id, child: { $in: childIds }, isActive: true, childInside: true }).select('child name');
  const zoneMap = {};
  insideZones.forEach((z) => { (zoneMap[String(z.child)] ||= []).push(z.name); });

  res.json({
    children: links
      .filter((l) => l.child)
      .map((l) => ({
        linkId: l._id,
        status: l.status,
        user: l.child,
        activeAlerts: countMap[String(l.child._id)]?.count || 0,
        hasPanic: Boolean(countMap[String(l.child._id)]?.hasPanic),
        zonesInside: zoneMap[String(l.child._id)] || [],
      })),
  });
});

// POST /api/links  { email }  — parent sends a link request to a child account
router.post('/', requireRole('parent'), async (req, res) => {
  const email = normEmail(req.body?.email);
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });

  const child = await User.findOne({ email });
  if (!child) return res.status(404).json({ error: 'No account found with that email. Ask your child to register first.' });
  if (child.role !== 'child') return res.status(400).json({ error: 'That account is not registered as a child account' });

  const existing = await Link.findOne({ parent: req.user._id, child: child._id });
  if (existing) {
    return res.status(409).json({
      error: existing.status === 'accepted' ? 'This child is already linked to you' : 'A request is already pending',
    });
  }

  const link = await Link.create({ parent: req.user._id, child: child._id });

  sendEmail({
    to: child.email,
    subject: `${req.user.name} wants to link with you on C-Tracker`,
    html: `<p><strong>${escapeHtml(req.user.name)}</strong> (${escapeHtml(req.user.email)}) has asked to be your guardian on C-Tracker.</p>
           <p>Log in to C-Tracker to accept or decline the request.</p>`,
  });

  res.status(201).json({ message: `Request sent to ${child.name}. They need to accept it.`, linkId: link._id });
});

// PUT /api/links/:id/accept  — child accepts a pending request
router.put('/:id/accept', requireRole('child'), async (req, res) => {
  const link = await Link.findOne({ _id: req.params.id, child: req.user._id });
  if (!link) return res.status(404).json({ error: 'Request not found' });
  link.status = 'accepted';
  await link.save();
  res.json({ message: 'Guardian linked. They can now see your location and alerts.' });
});

// DELETE /api/links/:id  — either side can decline / remove a link
router.delete('/:id', async (req, res) => {
  const link = await Link.findOneAndDelete({
    _id: req.params.id,
    $or: [{ parent: req.user._id }, { child: req.user._id }],
  });
  if (!link) return res.status(404).json({ error: 'Link not found' });
  // The parent's safe zones for this child no longer make sense once unlinked.
  await Geofence.deleteMany({ parent: link.parent, child: link.child });
  res.json({ message: 'Link removed' });
});

export default router;
