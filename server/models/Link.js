import mongoose from 'mongoose';

// A parent <-> child relationship. Created by the parent, accepted by the child.
const linkSchema = new mongoose.Schema(
  {
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    child: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
  },
  { timestamps: true }
);

linkSchema.index({ parent: 1, child: 1 }, { unique: true });
linkSchema.index({ child: 1, status: 1 });

export default mongoose.model('Link', linkSchema);
