import mongoose from 'mongoose';

/** The user's AI consultation history, kept per person asked about ('self' or a family member), so past chats stay readable. */
const schema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    profile: { type: String, default: 'self' },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 8000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ customer: 1, profile: 1, createdAt: 1 });

export const AiMessage = mongoose.model('AiMessage', schema);
