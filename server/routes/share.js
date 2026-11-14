import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import ShareToken from '../models/ShareToken.js';
import Location from '../models/Location.js';
import { requireAuth } from '../middleware/auth.js';
import { thin } from '../utils/thin.js';

const router = express.Router();

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
const linkFor = (token) => `${clientUrl()}/share/${token}`;

const serialize = (t) => ({
  _id: t._id,
  label: t.label,
  link: linkFor(t.token),
  hasPassword: Boolean(t.passwordHash),
  expiresAt: t.expiresAt,
  revoked: t.revoked,
  views: t.views,
  createdAt: t.createdAt,
  isLive: !t.revoked && t.expiresAt > new Date(),
});

// POST /api/share  { expiresInMinutes, password?, label? }
router.post('/', requireAuth, async (req, res) => {
  const minutes = Number(req.body?.expiresInMinutes) || 60;
  if (minutes < 5 || minutes > 7 * 24 * 60) {
    return res.status(400).json({ error: 'Expiry must be between 5 minutes and 7 days' });
  }
  const password = String(req.body?.password || '');
  if (password && password.length < 4) return res.status(400).json({ error: 'Link password must be at least 4 characters' });

  const share = await ShareToken.create({
    user: req.user._id,
    token: crypto.randomBytes(16).toString('hex'),
    label: String(req.body?.label || '').trim().slice(0, 60),
    passwordHash: password ? await bcrypt.hash(password, 10) : null,
    expiresAt: new Date(Date.now() + minutes * 60000),
  });
  res.status(201).json({ message: 'Share link created', share: serialize(share) });
});

// GET /api/share  — my links
router.get('/', requireAuth, async (req, res) => {
  const shares = await ShareToken.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ shares: shares.map(serialize) });
});

// DELETE /api/share/:id  — revoke
router.delete('/:id', requireAuth, async (req, res) => {
  const share = await ShareToken.findOne({ _id: req.params.id, user: req.user._id });
  if (!share) return res.status(404).json({ error: 'Link not found' });
  share.revoked = true;
  await share.save();
  res.json({ message: 'Link revoked', share: serialize(share) });
});

// POST /api/share/public/:token  { password? }  — no login needed
// Returns only the latest position and the trail from the link's lifetime (max 24h).
router.post('/public/:token', async (req, res) => {
  const share = await ShareToken.findOne({ token: req.params.token }).populate('user', 'name lastLocation isActive');
  if (!share || !share.user || !share.user.isActive) return res.status(404).json({ error: 'This link is invalid' });
  if (share.revoked) return res.status(410).json({ error: 'This link has been revoked' });
  if (share.expiresAt < new Date()) return res.status(410).json({ error: 'This link has expired' });

  if (share.passwordHash) {
    const password = String(req.body?.password || '');
    if (!password) return res.status(401).json({ error: 'Password required', passwordRequired: true });
    if (!(await bcrypt.compare(password, share.passwordHash))) {
      return res.status(401).json({ error: 'Wrong password', passwordRequired: true });
    }
  }

  if (req.body?.firstView) {
    share.views += 1;
    await share.save();
  }

  const since = new Date(Math.max(share.createdAt.getTime(), Date.now() - 24 * 3600 * 1000));
  // Whole window (link lifetime, max 24 h), thinned evenly so it isn't just the last hour or two.
  const all = await Location.find({ user: share.user._id, timestamp: { $gte: since } })
    .sort({ timestamp: -1 })
    .limit(20000)
    .select('latitude longitude timestamp -_id')
    .lean();
  const trail = thin(all, 400);

  res.json({
    name: share.user.name,
    label: share.label,
    expiresAt: share.expiresAt,
    lastLocation: share.user.lastLocation,
    trail,
  });
});

export default router;
