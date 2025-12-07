import express from 'express';
import PanicAlert from '../models/PanicAlert.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

// POST /api/panic/trigger
router.post('/trigger', authenticate, async (req, res) => {
  const { latitude, longitude, message } = req.body;

  const alert = new PanicAlert({
    user: req.user.id,
    latitude,
    longitude,
    message
  });

  await alert.save();
  res.json({ message: 'Panic alert triggered successfully' });
});

// GET /api/panic/my-alerts
router.get('/my-alerts', authenticate, async (req, res) => {
  const alerts = await PanicAlert.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(alerts);
});

export default router;
