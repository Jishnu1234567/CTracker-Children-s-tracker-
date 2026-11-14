import mongoose from 'mongoose';

const lastLocationSchema = new mongoose.Schema(
  {
    latitude: Number,
    longitude: Number,
    accuracy: Number,
    battery: Number,
    source: String, // 'web' (browser page) or 'device' (background phone app)
    updatedAt: Date,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['parent', 'child', 'admin'], default: 'parent' },
    phone: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    lastLocation: { type: lastLocationSchema, default: null },
    lastLoginAt: Date,
    // Secret key that a background tracking app (Traccar Client) uses instead of a login.
    deviceKey: { type: String, select: false, index: { unique: true, sparse: true } },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    phone: this.phone,
    isActive: this.isActive,
    lastLocation: this.lastLocation,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
