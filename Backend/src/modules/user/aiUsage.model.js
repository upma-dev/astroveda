import mongoose from 'mongoose';

/** How many AI questions a user has asked on one (India) day. One row per user per day. */
const schema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  day: { type: String, required: true }, // YYYY-MM-DD, India time
  count: { type: Number, default: 0, min: 0 },
  startedAt: { type: Date, default: null }, // the first question of the day starts the free-time clock
  notified: { type: Boolean, default: false }, // told once that the free chat is over
  createdAt: { type: Date, default: Date.now, expires: 3 * 86400 }, // old rows clean themselves up
});
schema.index({ customer: 1, day: 1 }, { unique: true });

export const AiUsage = mongoose.model('AiUsage', schema);
