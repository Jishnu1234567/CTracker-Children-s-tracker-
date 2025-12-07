import express from 'express';
import Location from '../models/Location.js';
import User from '../models/User.js';
import verifyToken from '../middleware/verifyToken.js';
import sendEmail from '../utils/sendEmail.js';
import TrustedContact from '../models/TrustedContact.js';

const router = express.Router();

// POST /api/location/share
router.post('/share', verifyToken, async (req, res) => {
  const { latitude, longitude, sharedWithEmails } = req.body;

  try {
    // Convert emails to user IDs
    const sharedUsers = await Promise.all(
      (sharedWithEmails || []).map(async (email) => {
        const user = await User.findOne({ email });
        return user ? user._id : null;
      })
    );

    const location = new Location({
      user: req.user.id,
      latitude,
      longitude,
      timestamp: new Date(),
      sharedWith: sharedUsers.filter(Boolean),
    });

    await location.save();
    res.status(201).json({ message: 'Location shared successfully' });
  } catch (err) {
    console.error('❌ Error sharing location:', err);
    res.status(500).json({ error: 'Failed to share location' });
  }
});

// GET /api/location/history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const locations = await Location.find({ user: req.user.id }).sort({ timestamp: -1 });
    res.json(locations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// GET /api/location/shared/:email
router.get('/shared/:email', verifyToken, async (req, res) => {
  try {
    const targetUser = await User.findOne({ email: req.params.email });
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const latestLocation = await Location.findOne({
      user: targetUser._id,
      sharedWith: req.user.id,
    }).sort({ timestamp: -1 });

    if (!latestLocation) {
      return res.status(403).json({ error: 'Location not shared with you' });
    }

    res.json({
      latitude: latestLocation.latitude,
      longitude: latestLocation.longitude,
      timestamp: latestLocation.timestamp,
    });
  } catch (err) {
    console.error('❌ Error fetching shared location:', err);
    res.status(500).json({ error: 'Failed to fetch location' });
  }
});

// ✅ POST /api/location/panic
router.post('/panic', verifyToken, async (req, res) => {
  const { latitude, longitude } = req.body;

  try {
    // Save panic location
    const location = new Location({
      user: req.user.id,
      latitude,
      longitude,
      timestamp: new Date(),
      isPanic: true,
    });
    await location.save();

    // ✅ Get user and trusted contacts from the TrustedContact collection
    const user = await User.findById(req.user.id);
    const trusted = await TrustedContact.find({ user: req.user.id });

    if (!trusted || trusted.length === 0) {
      return res.status(400).json({ error: 'No trusted contacts found' });
    }

    for (let contact of trusted) {
      if (!contact.email) continue;

      await sendEmail({
        to: contact.email,
        subject: `🚨 Panic Alert from ${user.name || user.email}`,
        html: `
          <p><strong>${user.name || user.email}</strong> has triggered a <span style="color:red;">panic alert</span>.</p>
          <p>📍 <a href="https://www.google.com/maps?q=${latitude},${longitude}" target="_blank">View Location on Google Maps</a></p>
          <p>Please check on them immediately.</p>
        `,
      });
    }

    res.status(200).json({ message: 'Panic alert sent to trusted contacts' });
  } catch (err) {
    console.error('❌ Panic alert error:', err);
    res.status(500).json({ error: 'Failed to send panic alert' });
  }
});

export default router;
