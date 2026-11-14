import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from './app.js';
import User from './models/User.js';
import { emailEnabled } from './utils/sendEmail.js';

const { PORT = 5000, MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error('❌ MONGO_URI and JWT_SECRET must be set in server/.env (see .env.example)');
  process.exit(1);
}

// Creates the admin account from .env on first start, so the admin dashboard is usable.
async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (await User.exists({ email })) return;
  await User.create({ name: 'Administrator', email, password: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin' });
  console.log(`👤 Admin account created: ${email}`);
}

try {
  await mongoose.connect(MONGO_URI);
  console.log('✅ MongoDB connected');
  await seedAdmin();
  app.listen(PORT, () => {
    console.log(`🚀 API running on http://localhost:${PORT}`);
    if (!emailEnabled()) console.log('📧 SMTP not configured: emails will be logged to the console instead of sent');
  });
} catch (err) {
  console.error('❌ MongoDB connection failed:', err.message);
  console.error('   Is MongoDB running? Check MONGO_URI in server/.env');
  process.exit(1);
}
