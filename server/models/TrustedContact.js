import mongoose from 'mongoose';

// Emergency contacts (need not be app users) who get an email on SOS.
const trustedContactSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    relation: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

trustedContactSchema.index({ user: 1, email: 1 }, { unique: true });

export default mongoose.model('TrustedContact', trustedContactSchema);
