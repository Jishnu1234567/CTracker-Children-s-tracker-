import mongoose from 'mongoose';

const trustedContactSchema = new mongoose.Schema({
  name: String,
  email: String,
}, { _id: false }); // Disable auto _id for subdocs

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  // ✅ New field for trusted contacts
  trustedContacts: [trustedContactSchema],
}, { timestamps: true });

export default mongoose.model('User', UserSchema);
