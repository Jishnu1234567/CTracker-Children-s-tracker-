import mongoose from 'mongoose';

// A circular "safe zone" a parent defines for a child (e.g. Home, School).
const geofenceSchema = new mongoose.Schema(
  {
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    child: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    radius: { type: Number, required: true, min: 50, max: 10000 }, // metres
    isActive: { type: Boolean, default: true },
    childInside: { type: Boolean, default: null }, // last known state, used to detect transitions
  },
  { timestamps: true }
);

geofenceSchema.index({ child: 1, isActive: 1 });
geofenceSchema.index({ parent: 1, child: 1 });

export default mongoose.model('Geofence', geofenceSchema);
