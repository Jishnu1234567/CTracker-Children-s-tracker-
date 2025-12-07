import mongoose from 'mongoose';

const PanicAlertSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  latitude: Number,
  longitude: Number,
  message: String,
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('PanicAlert', PanicAlertSchema);
