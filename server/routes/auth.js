import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { isEmail, normEmail } from '../utils/validate.js';

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/register  { name, email, password, role: 'parent' | 'child', phone? }
router.post('/register', async (req, res) => {
  const { name, password, role = 'parent', phone = '' } = req.body || {};
  const email = normEmail(req.body?.email);

  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  if (!['parent', 'child'].includes(role)) {
    return res.status(400).json({ error: 'Role must be parent or child' });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const user = await User.create({
    name: name.trim(),
    email,
    password: await bcrypt.hash(password, 10),
    role,
    phone: String(phone).trim(),
  });

  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  const email = normEmail(req.body?.email);
  const password = req.body?.password || '';

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password, so accounts can't be enumerated.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }
  if (!user.isActive) return res.status(403).json({ error: 'Your account has been disabled by an admin' });

  user.lastLoginAt = new Date();
  await user.save();

  res.json({ token: signToken(user), user: user.toPublic() });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() });
});

export default router;
