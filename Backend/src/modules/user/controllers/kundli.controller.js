import { remember, noteLanguage, findRecord, unlockedUntil, freeQuota } from './kundliRecord.controller.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { SIGNS, predictionFor } from '../../../utils/jyotish.js';
import { englishOf } from '../../../core/notifications/horoscope.service.js';
import { buildKundli, matchKundli, plainReading } from '../../../utils/kundli.js';
import { detailedKundli } from '../../../utils/kundliTables.js';
import { CITY_LIST } from '../../../utils/cities.js';
import { resolvePlace } from '../places.js';
import { getPricing, toolPrice } from '../../../core/pricing/pricing.service.js';
import { debitWallet, creditWallet, logTransaction } from '../../../core/services/wallet.service.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { Horoscope } from '../../astrology/admin/models/astroContent.model.js';
import { Transaction } from '../../astrology/admin/models/finance.model.js';
import { detailedKundliPdf, milanPdf } from '../../../core/mail/kundliReport.js';
import { reportLanguage } from '../../../core/mail/reportLang.js';
import { completeText } from '../../assistant/assistant.controller.js';
import { cachedAnswer } from '../../../core/aiCache.js';
import crypto from 'node:crypto';
import { shortcutAccess, mustOpen } from '../shortcuts.js';
import { SharedReport } from '../sharedReport.model.js';
import { sketchReady } from './partnerSketch.controller.js';
import { palmReady } from './palmReading.controller.js';

// Free for every signed-in user, and for any person's birth details (not only their own).
const person = (p, label) => {
  const dob = String(p?.dob || '').slice(0, 10);
  const time = String(p?.time || '').slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) throw new ApiError(400, `${label}: please enter a valid date of birth`);
  const gender = ['male', 'female'].includes(p?.gender) ? p.gender : '';
  return { name: String(p?.name || '').trim().slice(0, 60), dob, time, ...(gender && { gender }) };
};

export const cities = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', CITY_LIST.map(({ name, state }) => ({ name, state }))));

/** A warm, short reading from the chart, by the app's AI (Gemini, then the backup). Returns '' if none answers. */
async function aiReading(k, name) {
  const chart = {
    lagna: k.lagna?.sign, moonSign: k.moonSign.sign, nakshatra: k.nakshatra, manglik: k.manglik.isManglik,
    planets: k.planets.map((p) => `${p.name} in ${p.sign}${p.house ? ` (house ${p.house})` : ''}${p.retro ? ' retrograde' : ''}`),
    currentMahadasha: k.dasha.list.find((d) => d.current), currentAntardasha: k.dasha.antar.find((d) => d.current),
  };
  // the same birth details (screen, then PDF) reuse one answer
  const request = {
    system: 'You are Samadhan AI, a kind Vedic astrologer. Write in clear, professional English, in Latin letters only (use Hindi terms such as Lagna, Dasha, Nakshatra where natural). Use only the chart given. Cover personality, career, relationships, health and the current dasha in short paragraphs with **bold** headings, under 250 words in all. No fear-mongering, no medical or financial guarantees. End with one line that astrology is guidance, and suggest talking to a live astrologer for deeper advice.',
    prompt: `Birth chart${name ? ` of ${name}` : ''}:\n${JSON.stringify(chart)}`,
    maxTokens: 1200,
  };
  return cachedAnswer(request, () => completeText(request));
}

/** What the admin set for a tool (Price Management): on/off, price, and the date it stays free until. */
const toolInfo = (pricing, key) => ({ enabled: pricing.tools[key].enabled, price: pricing.tools[key].price, freeUntil: pricing.tools[key].freeUntil, charge: toolPrice(pricing, key) });
export const tools = asyncHandler(async (req, res) => { const [p, access] = await Promise.all([getPricing(), shortcutAccess(req.user.sub)]); sendResponse(res, 200, 'OK', { access, kundli: toolInfo(p, 'kundli'), milan: toolInfo(p, 'milan'), kundliPdf: { ...toolInfo(p, 'kundliPdf'), ...(await freeQuota(req.user.sub, p)) }, sketch: { ...toolInfo(p, 'sketch'), enabled: p.tools.sketch.enabled && sketchReady() }, palm: { ...toolInfo(p, 'palm'), enabled: p.tools.palm.enabled && palmReady() } }); });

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
  await mustOpen(req.user.sub, 'kundli');
  const p = person(req.body, 'Kundli');
  const city = await resolvePlace(req.body?.place);
  const k = buildKundli({ ...p, place: city });
  if (!k) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  if (!city && req.body?.place) throw new ApiError(400, 'Please choose the place of birth from the list');
  const refund = await charge(req, await getPricing(), 'kundli', 'Kundli');
  let written;
  let reading;
  try { written = await aiReading(k, p.name); reading = written || plainReading(k); } catch (e) { await refund(); throw e; }
  await remember(req.user.sub, 'kundli', { ...p, place: req.body?.place || '', city }, { reading, ai: Boolean(written) });
  sendResponse(res, 200, 'OK', { name: p.name, ...detailedKundli(k, { ...p, place: city }), reading, ai: Boolean(written) });
});

/** A report PDF at the price the admin set for PDFs. The same one can be downloaded again free for 24 hours. */
async function sendPdf(req, res, { label, file, fileName, record }) {
  // the language chosen in the app: sent by the screen, else the one saved on the account
  const lang = reportLanguage(req.body?.lang || (await Customer.findById(req.user.sub).select('language').lean())?.language || 'en');
  const pricing = await getPricing();
  if (!pricing.tools.kundliPdf.enabled) throw new ApiError(503, 'Kundli PDF is not available right now.');
  const paid = await Transaction.exists({ customer: req.user.sub, reference: label, status: 'success', createdAt: { $gt: new Date(Date.now() - 24 * 3_600_000) } });
  const earlier = await findRecord(req.user.sub, record.kind, record.input);
  if (!earlier) await mustOpen(req.user.sub, record.kind); // one made while it was open stays theirs
  const again = Boolean(paid || unlockedUntil(earlier));
  const price = toolPrice(pricing, 'kundliPdf');
  const { freeLeft } = await freeQuota(req.user.sub, pricing);
  // stop before the costly part if the wallet cannot pay
  if (price > 0 && !again && !freeLeft && !(await Customer.exists({ _id: req.user.sub, walletBalance: { $gte: price } }))) throw new ApiError(400, `Please add money to your wallet. This PDF costs Rs. ${price}.`);
  const bytes = await file(pricing.business, lang);

  // only once the file is ready: again within a day, free because there is no price, one of the free ones, or paid
  let how = again ? 'again' : 'free';
  if (price > 0 && !again) {
    const total = pricing.tools.kundliPdf.freeDownloads || 0;
    const took = total > 0 && (await Customer.updateOne({ _id: req.user.sub, $or: [{ pdfFreeUsed: { $lt: total } }, { pdfFreeUsed: null }] }, { $inc: { pdfFreeUsed: 1 } })).modifiedCount;
    how = took ? 'quota' : 'paid';
    if (!took) await charge(req, pricing, 'kundliPdf', label);
  }
  const opens = how === 'quota' || how === 'paid';
  await remember(req.user.sub, record.kind, record.input, { pdfAt: new Date(), pdfLang: lang, ...(opens && { unlockedAt: new Date() }) }, { at: new Date(), lang, amount: how === 'paid' ? price : 0, how });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${fileName}"` }).send(bytes);
}

/**
 * The PDF shown inside the app, free. While the PDF has a price and was not bought, only the first pages are drawn and
 * the rest is a "download to read" page; downloading is what is paid for.
 */
async function sendPreview(req, res, { label, file, record }) {
  const lang = reportLanguage(req.body?.lang || 'en');
  const earlier = await findRecord(req.user.sub, record.kind, record.input);
  if (!earlier) await mustOpen(req.user.sub, record.kind);
  await noteLanguage(req.user.sub, record.kind, record.input, lang);
  const pricing = await getPricing();
  if (!pricing.tools.kundliPdf.enabled) throw new ApiError(503, 'Kundli PDF is not available right now.');
  const bought = toolPrice(pricing, 'kundliPdf') <= 0
    || (await Transaction.exists({ customer: req.user.sub, reference: label, status: 'success', createdAt: { $gt: new Date(Date.now() - 24 * 3_600_000) } }))
    || unlockedUntil(earlier);
  res.set({ 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' }).send(await file(pricing.business, lang, Boolean(bought)));
}
const kundliLabel = (p, city) => `Kundli PDF · ${p.name || 'no name'} · ${p.dob} ${p.time} · ${city?.name || ''}`;
const milanLabel = (boy, girl) => `Kundli Milan PDF · ${boy.name} ${boy.dob} ${boy.time} · ${girl.name} ${girl.dob} ${girl.time}`;

export const kundliPreview = asyncHandler(async (req, res) => {
  const p = person(req.body, 'Kundli');
  const city = await resolvePlace(req.body?.place);
  const k = buildKundli({ ...p, place: city });
  if (!k) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  await sendPreview(req, res, { label: kundliLabel(p, city), record: { kind: 'kundli', input: { ...p, city } }, file: (business, lang, bought) => detailedKundliPdf({ business, lang, kundli: k, name: p.name, place: city, limit: bought ? 0 : 3 }) });
});

export const milanPreview = asyncHandler(async (req, res) => {
  const boy = person(req.body?.boy, 'Male');
  const girl = person(req.body?.girl, 'Female');
  const match = matchKundli(boy, girl);
  if (!match) throw new ApiError(400, 'Please enter valid dates of birth');
  await sendPreview(req, res, { label: milanLabel(boy, girl), record: { kind: 'milan', input: { boy, girl } }, file: (business, lang, bought) => milanPdf({ business, lang, match, boy, girl, limit: bought ? 0 : 2 }) });
});

export const kundliDownload = asyncHandler(async (req, res) => {
  const p = person(req.body, 'Kundli');
  const city = await resolvePlace(req.body?.place);
  const k = buildKundli({ ...p, place: city });
  if (!k) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  await sendPdf(req, res, {
    label: kundliLabel(p, city),
    fileName: 'kundli.pdf',
    record: { kind: 'kundli', input: { ...p, place: req.body?.place || '', city } },
    file: (business, lang) => detailedKundliPdf({ business, lang, kundli: k, name: p.name, place: city }),
  });
});

export const milanDownload = asyncHandler(async (req, res) => {
  const boy = person(req.body?.boy, 'Male');
  const girl = person(req.body?.girl, 'Female');
  const match = matchKundli(boy, girl);
  if (!match) throw new ApiError(400, 'Please enter valid dates of birth');
  await sendPdf(req, res, {
    label: milanLabel(boy, girl),
    fileName: 'kundli-milan.pdf',
    record: { kind: 'milan', input: { boy, girl } },
    file: (business, lang) => milanPdf({ business, lang, match, boy, girl }),
  });
});

export const milan = asyncHandler(async (req, res) => {
  await mustOpen(req.user.sub, 'milan');
  const boy = person(req.body?.boy, 'Male');
  const girl = person(req.body?.girl, 'Female');
  const m = matchKundli(boy, girl);
  if (!m) throw new ApiError(400, 'Please enter valid dates of birth');
  await charge(req, await getPricing(), 'milan', 'Kundli Milan');
  await remember(req.user.sub, 'milan', { boy, girl });
  sendResponse(res, 200, 'OK', { ...m, boy: { ...m.boy, name: boy.name }, girl: { ...m.girl, name: girl.name } });
});

/** Rashifal for any of the 12 signs: the admin's published text if there is one, plus today's Moon-based note. */
export const rashifal = asyncHandler(async (req, res) => {
  const sign = SIGNS.find((s) => s.toLowerCase() === String(req.params.sign).toLowerCase());
  if (!sign) throw new ApiError(404, 'Sign not found');
  await mustOpen(req.user.sub, 'rashifal');
  const rows = await Horoscope.find({ sign }).sort({ publishDate: -1 }).lean();
  const pick = (period) => englishOf(rows.find((h) => h.period === period));
  const today = predictionFor(sign);
  sendResponse(res, 200, 'OK', { sign, daily: pick('daily'), weekly: pick('weekly'), monthly: pick('monthly'), today: { ...today, text: today.textEn } });
});

// ---------- a link to show a report to someone else ----------
/** Makes a link to the report. Whoever opens it sees the same report as the preview here; the whole one only if it was already unlocked. */
export const shareReport = asyncHandler(async (req, res) => {
  const lang = reportLanguage(req.body?.lang || 'en');
  const pricing = await getPricing();
  if (!pricing.tools.kundliPdf.enabled) throw new ApiError(503, 'Kundli PDF is not available right now.');
  let kind, input, label;
  if (req.body?.kind === 'milan') {
    const boy = person(req.body?.boy, 'Male');
    const girl = person(req.body?.girl, 'Female');
    if (!matchKundli(boy, girl)) throw new ApiError(400, 'Please enter valid dates of birth');
    [kind, input, label] = ['milan', { boy, girl }, milanLabel(boy, girl)];
  } else {
    const p = person(req.body, 'Kundli');
    const city = await resolvePlace(req.body?.place);
    if (!buildKundli({ ...p, place: city })) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
    [kind, input, label] = ['kundli', { ...p, city }, kundliLabel(p, city)];
  }
  const earlier = await findRecord(req.user.sub, kind, input);
  if (!earlier) await mustOpen(req.user.sub, kind);
  const full = toolPrice(pricing, 'kundliPdf') <= 0
    || Boolean(await Transaction.exists({ customer: req.user.sub, reference: label, status: 'success', createdAt: { $gt: new Date(Date.now() - 24 * 3_600_000) } }))
    || Boolean(unlockedUntil(earlier));
  const token = crypto.randomBytes(18).toString('base64url');
  await SharedReport.create({ token, customer: req.user.sub, kind, input, lang, full });
  sendResponse(res, 200, 'OK', { url: `${req.protocol}://${req.get('host')}/api/v1/public/report/${token}` });
});

/** Opens a shared link, no login: the PDF itself. */
export const openShared = asyncHandler(async (req, res) => {
  const link = /^[\w-]{20,30}$/.test(req.params.token) && (await SharedReport.findOneAndUpdate({ token: req.params.token }, { $inc: { opens: 1 } }).lean());
  if (!link) throw new ApiError(404, 'This link has expired or is not valid.');
  const pricing = await getPricing();
  if (!pricing.tools.kundliPdf.enabled) throw new ApiError(503, 'Kundli PDF is not available right now.');
  const { kind, input, lang, full } = link;
  let bytes, name;
  if (kind === 'milan') {
    const match = matchKundli(input.boy, input.girl);
    bytes = await milanPdf({ business: pricing.business, lang, match, boy: input.boy, girl: input.girl, limit: full ? 0 : 2 });
    name = 'kundli-milan.pdf';
  } else {
    const k = buildKundli({ name: input.name, dob: input.dob, time: input.time, place: input.city });
    bytes = await detailedKundliPdf({ business: pricing.business, lang, kundli: k, name: input.name, place: input.city, limit: full ? 0 : 3 });
    name = 'kundli.pdf';
  }
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${name}"`, 'Cache-Control': 'no-store' }).send(bytes);
});
