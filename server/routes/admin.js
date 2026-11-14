import express from 'express';
import User from '../models/User.js';
import Link from '../models/Link.js';
import Location from '../models/Location.js';
import Alert from '../models/Alert.js';
import Geofence from '../models/Geofence.js';
import TrustedContact from '../models/TrustedContact.js';
import ShareToken from '../models/ShareToken.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  const tz = /^[A-Za-z_]+(\/[A-Za-z_+-]+)*$/.test(String(req.query.tz || '')) ? String(req.query.tz) : 'UTC';
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const [roles, links, locations, locations24h, activeAlerts, alerts24h, geofences, disabled, alertsByDay] =
    await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Link.countDocuments({ status: 'accepted' }),
      Location.estimatedDocumentCount(),
      Location.countDocuments({ timestamp: { $gte: dayAgo } }),
      Alert.countDocuments({ status: 'active' }),
      Alert.countDocuments({ createdAt: { $gte: dayAgo } }),
      Geofence.countDocuments(),
      User.countDocuments({ isActive: false }),
      Alert.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

  const byRole = Object.fromEntries(roles.map((r) => [r._id, r.count]));
  res.json({
    users: { total: roles.reduce((s, r) => s + r.count, 0), parents: byRole.parent || 0, children: byRole.child || 0, admins: byRole.admin || 0, disabled },
    links,
    locations,
    locations24h,
    activeAlerts,
    alerts24h,
    geofences,
    alertsByDay,
  });
});

// GET /api/admin/users?search=&role=
router.get('/users', async (req, res) => {
  const filter = {};
  if (['parent', 'child', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json({ users: users.map((u) => ({ ...u.toPublic(), lastLoginAt: u.lastLoginAt })) });
});

// PATCH /api/admin/users/:id  { isActive?, role? }
router.patch('/users/:id', async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ error: 'You cannot change your own admin account here' });
  }
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (typeof req.body?.isActive === 'boolean') user.isActive = req.body.isActive;
  if (req.body?.role !== undefined) {
    if (!['parent', 'child', 'admin'].includes(req.body.role)) return res.status(400).json({ error: 'Invalid role' });
    if (req.body.role !== user.role) {
      user.role = req.body.role;
      // Parent/child links only make sense for the original roles.
      await Link.deleteMany({ $or: [{ parent: user._id }, { child: user._id }] });
      await Geofence.deleteMany({ $or: [{ parent: user._id }, { child: user._id }] });
    }
  }
  await user.save();
  res.json({ message: 'User updated', user: user.toPublic() });
});

// DELETE /api/admin/users/:id  — removes the user and all their data
router.delete('/users/:id', async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const id = user._id;
  await Promise.all([
    Link.deleteMany({ $or: [{ parent: id }, { child: id }] }),
    Location.deleteMany({ user: id }),
    Alert.deleteMany({ user: id }),
    Geofence.deleteMany({ $or: [{ parent: id }, { child: id }] }),
    TrustedContact.deleteMany({ user: id }),
    ShareToken.deleteMany({ user: id }),
  ]);
  res.json({ message: `Deleted ${user.email} and all their data` });
});

export default router;
