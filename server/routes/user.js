import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { isEmail, normEmail } from '../utils/validate.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/user/me
router.get('/me', (req, res) => res.json({ user: req.user.toPublic() }));

// PUT /api/user/me  { name?, email?, phone? }  — role and isActive cannot be changed here
router.put('/me', async (req, res) => {
  const { name, phone } = req.body || {};
  const user = req.user;

  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ error: 'Name cannot be empty' });
    user.name = String(name).trim();
  }
  if (phone !== undefined) user.phone = String(phone).trim();
  if (req.body?.email !== undefined) {
    const email = normEmail(req.body.email);
    if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
    if (email !== user.email && (await User.exists({ email }))) {
      return res.status(409).json({ error: 'That email is already used by another account' });
    }
    user.email = email;
  }

  await user.save();
  res.json({ message: 'Profile updated', user: user.toPublic() });
});

// PUT /api/user/me/password  { currentPassword, newPassword }
router.put('/me/password', async (req, res) => {
  const { currentPassword = '', newPassword = '' } = req.body || {};
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Password changed' });
});

export default router;
