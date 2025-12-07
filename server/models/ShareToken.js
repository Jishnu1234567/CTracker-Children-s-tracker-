import mongoose from 'mongoose';

const ShareTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  token: String,
  expiresAt: Date,
  password: String, // optional
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('ShareToken', ShareTokenSchema);
