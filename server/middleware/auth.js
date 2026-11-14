import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Verifies the Bearer token and loads the user. Rejects disabled accounts.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not logged in' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Session expired, please log in again' });
  }

  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  if (!user.isActive) return res.status(403).json({ error: 'Your account has been disabled' });

  req.user = user;
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'You do not have permission to do this' });
  }
  next();
};
