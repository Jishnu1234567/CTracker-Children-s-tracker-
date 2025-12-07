import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // NEW FIELD
  isPanic: {
  type: Boolean,
  default: false,
}

});

export default mongoose.model('Location', locationSchema);
