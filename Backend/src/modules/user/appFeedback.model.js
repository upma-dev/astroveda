import mongoose from 'mongoose';

/** A user's rating of the app itself (not of an astrologer). One per user: rating again replaces it. */
const appFeedbackSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', maxlength: 600 },
    tags: [{ type: String, maxlength: 40 }],
    source: { type: String, default: 'kundli' },
  },
  { timestamps: true }
);

export const AppFeedback = mongoose.model('AppFeedback', appFeedbackSchema);
