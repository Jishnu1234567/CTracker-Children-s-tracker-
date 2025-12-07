import express from 'express';
import ShareToken from '../models/ShareToken.js';
import Location from '../models/Location.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const router = express.Router();

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

// POST /api/share/create
router.post('/create', authenticate, async (req, res) => {
  const { password, expiresInMinutes } = req.body;
  const token = crypto.randomBytes(12).toString('hex');
  const expiresAt = new Date(Date.now() + (expiresInMinutes || 10) * 60000);

  const newToken = new ShareToken({
    user: req.user.id,
    token,
    password,
    expiresAt
  });

  await newToken.save();
  res.json({ link: `http://localhost:5173/share/${token}` });
});

// GET /api/share/:token
router.get('/:token', async (req, res) => {
  const tokenDoc = await ShareToken.findOne({ token: req.params.token }).populate('user');
  if (!tokenDoc) return res.status(404).json({ error: 'Invalid link' });
  if (tokenDoc.expiresAt < new Date()) return res.status(403).json({ error: 'Link expired' });

  const locations = await Location.find({ user: tokenDoc.user._id }).sort({ timestamp: -1 }).limit(10);
  res.json({ locations, user: tokenDoc.user.name });
});

// ✅ Fix the missing export
export default router;
