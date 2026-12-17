import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../../config/env.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { SIGNS, predictionFor } from '../../../utils/jyotish.js';
import { buildKundli, matchKundli, plainReading } from '../../../utils/kundli.js';
import { CITY_LIST, findCity } from '../../../utils/cities.js';
import { getPricing, toolPrice } from '../../../core/pricing/pricing.service.js';
import { debitWallet, creditWallet, logTransaction } from '../../../core/services/wallet.service.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { Horoscope } from '../../astrology/admin/models/astroContent.model.js';

// Free for every signed-in user, and for any person's birth details (not only their own).
const person = (p, label) => {
  const dob = String(p?.dob || '').slice(0, 10);
  const time = String(p?.time || '').slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new ApiError(400, `${label}: please enter a valid date of birth`);
  return { name: String(p?.name || '').trim().slice(0, 60), dob, time };
};

export const cities = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', CITY_LIST.map(({ name, state }) => ({ name, state }))));

let client = null;
/** A warm, short reading from the chart. Returns '' when no AI key is set or the call fails (the plain reading is used instead). */
async function aiReading(k, name) {
  if (!config.anthropicApiKey) return '';
  try {
    client ||= new Anthropic({ apiKey: config.anthropicApiKey });
    const chart = {
      lagna: k.lagna?.sign, moonSign: k.moonSign.sign, nakshatra: k.nakshatra, manglik: k.manglik.isManglik,
      planets: k.planets.map((p) => `${p.name} in ${p.sign}${p.house ? ` (house ${p.house})` : ''}${p.retro ? ' retrograde' : ''}`),
      currentMahadasha: k.dasha.list.find((d) => d.current), currentAntardasha: k.dasha.antar.find((d) => d.current),
    };
    const r = await client.messages.create({
      model: config.anthropicModel,
      max_tokens: 900,
      system: 'You are Samadhan AI, a kind Vedic astrologer. Write in clear, professional English (use Hindi terms such as Lagna, Dasha, Nakshatra where natural). Use only the chart given. Cover personality, career, relationships, health and the current dasha in short paragraphs with **bold** headings. No fear-mongering, no medical or financial guarantees. End with one line that astrology is guidance, and suggest talking to a live astrologer for deeper advice.',
      messages: [{ role: 'user', content: `Birth chart${name ? ` of ${name}` : ''}:\n${JSON.stringify(chart)}` }],
    });
    return r.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  } catch (e) {
    console.error('kundli AI reading failed:', e?.message || e);
    return '';
  }
}

/** What the admin set for a tool (Price Management): on/off, price, and the date it stays free until. */
const toolInfo = (pricing, key) => ({ enabled: pricing.tools[key].enabled, price: pricing.tools[key].price, freeUntil: pricing.tools[key].freeUntil, charge: toolPrice(pricing, key) });
export const tools = asyncHandler(async (_req, res) => { const p = await getPricing(); sendResponse(res, 200, 'OK', { kundli: toolInfo(p, 'kundli'), milan: toolInfo(p, 'milan') }); });

/** Takes the tool's price from the wallet (nothing while it is free). Returns a function that gives the money back. */
async function charge(req, pricing, key, label) {
  const t = pricing.tools[key];
  if (!t.enabled) throw new ApiError(503, `${label} is not available right now.`);
  const amount = toolPrice(pricing, key);
  if (!(amount > 0)) return async () => {};
  await debitWallet(req.user.sub, amount);
  const me = await Customer.findById(req.user.sub).select('name').lean();
  await logTransaction({ module: 'astrology', customer: req.user.sub, customerName: me?.name || '', type: 'report', method: 'wallet', amount, status: 'success', reference: label });
  return () => creditWallet(req.user.sub, amount);
}

export const kundli = asyncHandler(async (req, res) => {
  const p = person(req.body, 'Kundli');
  const city = findCity(req.body?.place);
  const k = buildKundli({ ...p, place: city });
  if (!k) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  if (!city && req.body?.place) throw new ApiError(400, 'Please choose the place of birth from the list');
  const refund = await charge(req, await getPricing(), 'kundli', 'Kundli');
  let reading;
  try { reading = (await aiReading(k, p.name)) || plainReading(k); } catch (e) { await refund(); throw e; }
  sendResponse(res, 200, 'OK', { name: p.name, ...k, reading, ai: Boolean(config.anthropicApiKey) });
});

export const milan = asyncHandler(async (req, res) => {
  const m = matchKundli(person(req.body?.boy, 'Male'), person(req.body?.girl, 'Female'));
  if (!m) throw new ApiError(400, 'Please enter valid dates of birth');
  await charge(req, await getPricing(), 'milan', 'Kundli Milan');
  sendResponse(res, 200, 'OK', { ...m, boy: { ...m.boy, name: String(req.body.boy.name || '').trim().slice(0, 60) }, girl: { ...m.girl, name: String(req.body.girl.name || '').trim().slice(0, 60) } });
});

/** Rashifal for any of the 12 signs: the admin's published text if there is one, plus today's Moon-based note. */
export const rashifal = asyncHandler(async (req, res) => {
  const sign = SIGNS.find((s) => s.toLowerCase() === String(req.params.sign).toLowerCase());
  if (!sign) throw new ApiError(404, 'Sign not found');
  const rows = await Horoscope.find({ sign }).sort({ publishDate: -1 }).lean();
  const pick = (period) => rows.find((h) => h.period === period)?.content || '';
  sendResponse(res, 200, 'OK', { sign, daily: pick('daily'), weekly: pick('weekly'), monthly: pick('monthly'), today: predictionFor(sign) });
});
