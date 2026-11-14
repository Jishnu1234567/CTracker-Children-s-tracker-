import mongoose from 'mongoose';

const shareTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true, unique: true },
    label: { type: String, trim: true, default: '' },
    passwordHash: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('ShareToken', shareTokenSchema);
