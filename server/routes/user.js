import express from 'express';
import User from '../models/User.js';
import verifyToken from '../middleware/verifyToken.js';
import TrustedContact from '../models/TrustedContact.js';

const router = express.Router();

// ✅ GET current user
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password'); // omit password
    res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ✅ UPDATE current user
router.put('/me', verifyToken, async (req, res) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: req.body },
      { new: true }
    ).select('-password');

    res.json({ message: 'Profile updated', user: updatedUser });
  } catch (err) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ✅ GET trusted contacts
router.get('/trusted', verifyToken, async (req, res) => {
  try {
    const contacts = await TrustedContact.find({ user: req.user.id });

    const cleanedContacts = contacts.map(contact => ({
      _id: contact._id,
      email: contact.email,
      name: contact.name || contact.email.split('@')[0],
    }));

    res.json(cleanedContacts);
  } catch (err) {
    console.error('Error fetching trusted contacts:', err);
    res.status(500).json({ error: 'Failed to fetch trusted contacts' });
  }
});

// ✅ ADD trusted contact
router.post('/add-trusted', verifyToken, async (req, res) => {
  try {
    const { email, name } = req.body;

    const targetUser = await User.findOne({ email });
    if (!targetUser) {
      return res.status(404).json({ error: 'User with this email does not exist' });
    }

    const alreadyExists = await TrustedContact.findOne({
      user: req.user.id,
      email,
    });

    if (alreadyExists) {
      return res.status(400).json({ error: 'Contact already added' });
    }

    const contact = new TrustedContact({
      user: req.user.id,
      email,
      name: name || null,
    });

    await contact.save();
    res.status(201).json({ message: 'Trusted contact added successfully' });
  } catch (err) {
    console.error('Error adding trusted contact:', err);
    res.status(500).json({ error: 'Failed to add trusted contact' });
  }
});

// ✅ UPDATE trusted contact
router.put('/edit-trusted/:id', verifyToken, async (req, res) => {
  try {
    const { name, email } = req.body;
    const { id } = req.params;

    const contact = await TrustedContact.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!contact) {
      return res.status(404).json({ error: 'Trusted contact not found' });
    }

    if (email) contact.email = email;
    if (name) contact.name = name;

    await contact.save();

    res.json({ message: 'Trusted contact updated successfully' });
  } catch (err) {
    console.error('Error updating trusted contact:', err);
    res.status(500).json({ error: 'Failed to update trusted contact' });
  }
});

// ✅ REMOVE trusted contact
router.delete('/trusted/:id', verifyToken, async (req, res) => {
  try {
    const contact = await TrustedContact.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found or unauthorized' });
    }

    res.json({ message: 'Trusted contact removed' });
  } catch (err) {
    console.error('Error removing trusted contact:', err);
    res.status(500).json({ error: 'Failed to remove trusted contact' });
  }
});




export default router;
