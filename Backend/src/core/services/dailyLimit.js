/**
 * How many times one person may make us call a paid or limited outside AI in a day. Kept in the database, so a server
 * restart does not reset it. Every call counts, also one that fails or is refunded: the provider was already used.
 */
import mongoose from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';

export const ApiUsage = mongoose.model('ApiUsage', new mongoose.Schema({
  key: { type: String, unique: true, required: true }, // feature | person | day (India)
  count: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 2 * 86400 },
}));

export async function useToday(feature, person, max) {
  const day = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const key = `${feature}|${person}|${day}`;
  await ApiUsage.updateOne({ key }, { $setOnInsert: { key } }, { upsert: true }).catch((e) => { if (e.code !== 11000) throw e; });
  // one atomic step, so two requests at the same moment cannot both take the last one
  const taken = await ApiUsage.updateOne({ key, count: { $lt: max } }, { $inc: { count: 1 } });
  if (!taken.modifiedCount) throw new ApiError(429, 'You have reached today\'s limit. Please try again tomorrow.');
}
