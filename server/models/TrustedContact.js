import mongoose from 'mongoose';

const trustedContactSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
  name: String,
});

export default mongoose.model('TrustedContact', trustedContactSchema);
