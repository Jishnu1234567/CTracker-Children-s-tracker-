import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  accuracy: Number,
  battery: Number,
  isPanic: { type: Boolean, default: false },
  source: { type: String, enum: ['web', 'device'], default: 'web' }, // browser page or background phone app
  timestamp: { type: Date, default: Date.now },
});

locationSchema.index({ user: 1, timestamp: -1 });
// Auto-delete points after 30 days to keep the database small (free Atlas tier is 512 MB).
locationSchema.index({ timestamp: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });

export default mongoose.model('Location', locationSchema);
