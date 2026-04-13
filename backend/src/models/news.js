import mongoose from 'mongoose';

const NewsSchema = new mongoose.Schema({
  text:       { type: String, required: true },
  prediction: { type: String },
  confidence: { type: Number },
  date:       { type: Date, default: Date.now },
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // ← link to user
});

export default mongoose.model('News', NewsSchema);