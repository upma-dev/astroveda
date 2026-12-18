/**
 * Translations of what comes from the database and everyone can see: astrologer and shop names, services, products,
 * banners. Each text is translated once per language by the AI and kept. Nothing personal to a user is ever sent.
 */
import mongoose from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { completeText } from '../assistant/assistant.controller.js';
import { googleTranslate } from '../../core/googleTranslate.js';
import { Setting } from '../../core/settings/setting.model.js';
import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
import { AstroCategory } from '../astrology/admin/models/astroCategory.model.js';
import { AstroService } from '../astrology/admin/models/astroContent.model.js';
import { Banner } from '../astrology/admin/models/marketing.model.js';
import { Product, ProductCategory } from '../ecommerce/admin/models/catalog.model.js';
import { AiGuide } from '../user/aiGuides.js';

const LANGUAGES = { hi: 'Hindi', mr: 'Marathi', gu: 'Gujarati', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', or: 'Odia', as: 'Assamese', ur: 'Urdu' };

const Translation = mongoose.model('Translation', new mongoose.Schema({
  lang: { type: String, required: true },
  source: { type: String, required: true },
  text: { type: String, required: true },
}).index({ lang: 1, source: 1 }, { unique: true }));

const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();

/** Every public text in the database (at most 1500). */
const publicTexts = async () => {
  const [astrologers, categories, services, banners, products, shopCategories, guides, home] = await Promise.all([
    Astrologer.find({ status: 'approved' }).select('name category servicesOffered city languages').limit(300).lean(),
    AstroCategory.find({ active: true }).select('name').lean(),
    AstroService.find({ active: true }).select('name tagline').lean(),
    Banner.find({ active: true }).select('title subtitle cta').limit(50).lean(),
    Product.find({ active: true, approval: 'approved' }).select('name vendorName').sort({ createdAt: -1 }).limit(500).lean(),
    ProductCategory.find().select('name').lean(),
    AiGuide.find({ active: true }).select('name topic').lean(),
    Setting.findOne({ key: 'astrology.home' }).lean(),
  ]);
  const all = [
    ...astrologers.flatMap((a) => [a.name, a.category, a.city, a.languages, ...(a.servicesOffered || [])]),
    ...categories.map((c) => c.name),
    ...services.flatMap((s) => [s.name, s.tagline]),
    ...banners.flatMap((b) => [b.title, b.subtitle, b.cta]),
    ...products.flatMap((p) => [p.name, p.vendorName]),
    ...shopCategories.map((c) => c.name),
    ...guides.flatMap((g) => [g.name, g.topic]),
    ...['plansTitle', 'servicesTitle', 'expertsTitle', 'dailyTitle', 'popupTitle', 'popupHeading', 'popupButton'].map((k) => home?.value?.[k]),
  ];
  return [...new Set(all.map(clean).filter((t) => t.length > 1 && t.length <= 300 && /[A-Za-z]/.test(t)))].slice(0, 1500);
};

const working = new Set();
/** Translates what is still missing, in batches. One run per language at a time; a failed batch waits for the next visit. */
export const translateMissing = async (lang, missing) => {
  if (working.has(lang)) return;
  working.add(lang);
  try {
    for (let i = 0; i < missing.length; i += 80) {
      const batch = missing.slice(i, i + 80);
      const answer = await completeText({
        system: `Translate these texts of an Indian astrology and shopping app into ${LANGUAGES[lang]}. Write names of people, shops and brands in ${LANGUAGES[lang]} script by sound (transliterate), do not translate their meaning. Keep numbers, ₹ and emoji. Reply with only a JSON object: keys are the exact input texts, values the result.`,
        prompt: JSON.stringify(batch),
        maxTokens: 8000,
      });
      let got;
      try { got = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)); } catch { got = await googleTranslate(batch, lang); }
      if (!Object.keys(got).length) break;
      const rows = batch.filter((s) => typeof got[s] === 'string' && got[s].trim());
      if (rows.length) await Translation.bulkWrite(rows.map((source) => ({ updateOne: { filter: { lang, source }, update: { $set: { text: got[source].trim() } }, upsert: true } })));
    }
  } catch (e) {
    console.error('content translation failed:', e.message);
  } finally {
    working.delete(lang);
  }
};

// never sent out or saved: e-mail addresses, long numbers (phone, account) and ID numbers
const PRIVATE = /@|\d{6,}|[A-Z]{5}\d{4}[A-Z]/;

/** Screen text the app has no translation for yet (a new section, a name): translated once by Google and kept. */
export const liveTranslate = asyncHandler(async (req, res) => {
  const lang = String(req.body?.lang || '');
  if (!LANGUAGES[lang]) throw new ApiError(404, 'Language not available');
  const texts = [...new Set((Array.isArray(req.body?.texts) ? req.body.texts : []).map(clean))].filter((t) => t.length > 1 && t.length <= 300 && !PRIVATE.test(t)).slice(0, 100);
  const rows = await Translation.find({ lang, source: { $in: texts } }).select('source text -_id').lean();
  const words = Object.fromEntries(rows.map((r) => [r.source, r.text]));
  const got = await googleTranslate(texts.filter((t) => !words[t]), lang);
  const fresh = Object.entries(got);
  if (fresh.length) await Translation.bulkWrite(fresh.map(([source, text]) => ({ updateOne: { filter: { lang, source }, update: { $set: { text } }, upsert: true } }))).catch(() => {});
  sendResponse(res, 200, 'OK', { words: { ...words, ...got } });
});

/** What is ready now; `pending` counts the texts being translated in the background. */
export const contentTranslations = asyncHandler(async (req, res) => {
  const lang = String(req.params.lang);
  if (!LANGUAGES[lang]) throw new ApiError(404, 'Language not available');
  const texts = await publicTexts();
  const rows = await Translation.find({ lang, source: { $in: texts } }).select('source text -_id').lean();
  const words = Object.fromEntries(rows.map((r) => [r.source, r.text]));
  const missing = texts.filter((t) => !words[t]);
  if (missing.length) translateMissing(lang, missing);
  sendResponse(res, 200, 'OK', { words, pending: missing.length });
});
