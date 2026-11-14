import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who the alert is about
    type: { type: String, enum: ['panic', 'geofence_exit', 'geofence_enter', 'checkin'], required: true },
    message: { type: String, default: '', maxlength: 500 },
    latitude: Number,
    longitude: Number,
    geofence: { type: mongoose.Schema.Types.ObjectId, ref: 'Geofence' },
    status: { type: String, enum: ['active', 'resolved'], default: 'active' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date,
    notifiedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

alertSchema.index({ user: 1, createdAt: -1 });
alertSchema.index({ status: 1, user: 1 });
alertSchema.index({ createdAt: -1 });

export default mongoose.model('Alert', alertSchema);
