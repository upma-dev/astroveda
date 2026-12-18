/** Remembers an AI answer for a month, so the same question about the same data is not paid for twice. */
import mongoose from 'mongoose';
import { createHash } from 'node:crypto';

const AiCache = mongoose.model('AiCache', new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 30 * 86400 },
}));

/** The saved answer for `input`, or what `ask()` returns (saved when it is not empty). A cache problem never blocks the answer. */
export const cachedAnswer = async (input, ask) => {
  const key = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const hit = await AiCache.findOne({ key }).lean().catch(() => null);
  if (hit) return hit.text;
  const text = await ask();
  if (text) await AiCache.updateOne({ key }, { $setOnInsert: { key, text } }, { upsert: true }).catch(() => {});
  return text;
};
