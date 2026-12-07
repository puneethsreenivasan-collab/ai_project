import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  // could belong to many batches
}, { timestamps: true });

export default mongoose.model('Course', courseSchema);