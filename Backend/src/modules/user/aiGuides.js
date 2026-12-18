/**
 * The AI astrologers a user can choose from, managed in Admin > AI Astrologers. All are the same AI with a different
 * focus and way of talking. Four ready-made ones are added when there is none.
 */
import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: () => new mongoose.Types.ObjectId().toString() }, // conversations are saved under it
  name: { type: String, required: true, trim: true, maxlength: 40 },
  topic: { type: String, default: '', maxlength: 60 },
  style: { type: String, default: '', maxlength: 600 },
  imageUrl: { type: String, default: '' },
  categories: { type: String, default: '' }, // comma separated: Love, Career ... used by the user's filter
  sortOrder: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true });
export const AiGuide = mongoose.model('AiGuide', schema);

const DEFAULTS = [
  { key: 'samadhan', imageUrl: '/ai/samadhan.svg', name: 'Samadhan AI', topic: 'Any question', style: 'You answer any life area in a balanced way.' },
  { key: 'arya', imageUrl: '/ai/arya.svg', name: 'Arya AI', topic: 'Career & money', style: 'You focus on career, business, studies and money; be direct and practical, and suggest next steps.' },
  { key: 'meera', imageUrl: '/ai/meera.svg', name: 'Meera AI', topic: 'Love & marriage', style: 'You focus on love, marriage and family; be gentle and understanding.' },
  { key: 'somesh', imageUrl: '/ai/somesh.svg', name: 'Somesh AI', topic: 'Remedies', style: 'You focus on the dasha and simple, free or inexpensive remedies (mantra, daan, good habits).' },
];

// what the ready-made ones help with, when the admin has not written it
const CATEGORIES = { samadhan: 'Love, Relationship, Health, Career, Money, Remedies', arya: 'Career, Money', meera: 'Love, Relationship', somesh: 'Remedies, Health' };
export const categoriesOf = (g) => String(g.categories || CATEGORIES[g.key] || '').split(',').map((c) => c.trim()).filter(Boolean);

export const seedGuides = async () => {
  if (await AiGuide.exists({})) return;
  await AiGuide.bulkWrite(DEFAULTS.map((g, i) => ({ updateOne: { filter: { key: g.key }, update: { $setOnInsert: { ...g, sortOrder: i } }, upsert: true } })));
};

export const activeGuides = async () => {
  await seedGuides();
  return AiGuide.find({ active: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
};
export const guideOf = async (key) => {
  const guides = await activeGuides();
  return guides.find((g) => g.key === key) || guides[0] || DEFAULTS[0];
};
/** Each AI astrologer keeps its own conversation. Samadhan AI keeps the older key, so earlier chats stay. */
export const historyKey = (profileId, guide) => (guide.key === 'samadhan' ? profileId : `${profileId}~${guide.key}`);
