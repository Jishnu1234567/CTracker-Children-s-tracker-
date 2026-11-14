import express from 'express';
import TrustedContact from '../models/TrustedContact.js';
import { requireAuth } from '../middleware/auth.js';
import { isEmail, normEmail } from '../utils/validate.js';

const router = express.Router();
router.use(requireAuth);

const MAX_CONTACTS = 10;

function readContact(body) {
  const name = String(body?.name || '').trim();
  const email = normEmail(body?.email);
  if (!name) return { error: 'Name is required' };
  if (!isEmail(email)) return { error: 'Enter a valid email address' };
  return {
    name,
    email,
    phone: String(body?.phone || '').trim(),
    relation: String(body?.relation || '').trim(),
  };
}

// GET /api/contacts
router.get('/', async (req, res) => {
  const contacts = await TrustedContact.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({ contacts });
});

// POST /api/contacts  { name, email, phone?, relation? }
router.post('/', async (req, res) => {
  const data = readContact(req.body);
  if (data.error) return res.status(400).json({ error: data.error });
  if (data.email === req.user.email) return res.status(400).json({ error: 'You cannot add yourself' });
  if ((await TrustedContact.countDocuments({ user: req.user._id })) >= MAX_CONTACTS) {
    return res.status(400).json({ error: `You can have at most ${MAX_CONTACTS} emergency contacts` });
  }
  if (await TrustedContact.exists({ user: req.user._id, email: data.email })) {
    return res.status(409).json({ error: 'This contact is already in your list' });
  }
  const contact = await TrustedContact.create({ ...data, user: req.user._id });
  res.status(201).json({ message: 'Contact added', contact });
});

// PUT /api/contacts/:id
router.put('/:id', async (req, res) => {
  const contact = await TrustedContact.findOne({ _id: req.params.id, user: req.user._id });
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  const data = readContact({ ...contact.toObject(), ...req.body });
  if (data.error) return res.status(400).json({ error: data.error });
  Object.assign(contact, data);
  await contact.save();
  res.json({ message: 'Contact updated', contact });
});

// DELETE /api/contacts/:id
router.delete('/:id', async (req, res) => {
  const contact = await TrustedContact.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  res.json({ message: 'Contact removed' });
});

export default router;
