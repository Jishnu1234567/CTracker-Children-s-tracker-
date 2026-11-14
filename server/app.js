import express from 'express';
import cors from 'cors';
import compression from 'compression';
import { rateLimit } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import linkRoutes from './routes/links.js';
import locationRoutes from './routes/location.js';
import alertRoutes from './routes/alerts.js';
import geofenceRoutes from './routes/geofences.js';
import contactRoutes from './routes/contacts.js';
import shareRoutes from './routes/share.js';
import adminRoutes from './routes/admin.js';
import deviceRoutes from './routes/device.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { emailEnabled } from './utils/sendEmail.js';

const app = express();
app.disable('x-powered-by');
// Only trust X-Forwarded-For when deployed behind a proxy (e.g. Render); otherwise clients could fake their IP.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, ''));
// Any localhost / 127.0.0.1 port is allowed so the dev server can run on 5174, 3000, etc.
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || LOCAL_ORIGIN.test(origin) || allowedOrigins.includes(origin)),
  })
);
app.use(compression());
app.use(express.json({ limit: '100kb' }));

// Slow down password guessing on login/register and on password-protected share links.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/share/public', rateLimit({ windowMs: 15 * 60 * 1000, max: 120 }));
// Phone apps may send form-encoded bodies and resend buffered points in bursts.
app.use('/api/device/report', express.urlencoded({ extended: false }), rateLimit({ windowMs: 15 * 60 * 1000, max: 900 }));

app.get('/api/health', (req, res) => res.json({ ok: true, email: emailEnabled(), time: new Date() }));

app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/links', linkRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/geofences', geofenceRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/share', shareRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/device', deviceRoutes);

app.use('/api', notFound);
app.use(errorHandler);

export default app;
