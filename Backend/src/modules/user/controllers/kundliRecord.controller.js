import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { buildKundli, matchKundli, plainReading } from '../../../utils/kundli.js';
import { detailedKundli } from '../../../utils/kundliTables.js';
import { getPricing, toolPrice } from '../../../core/pricing/pricing.service.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { detailedKundliPdf, milanPdf } from '../../../core/mail/kundliReport.js';
import { reportLanguage } from '../../../core/mail/reportLang.js';
import { KundliRecord } from '../kundliRecord.model.js';

const born = (p) => `${p.name || ''}|${p.dob}|${p.time || ''}`;

const keyOf = (kind, input) => (kind === 'milan' ? `milan|${born(input.boy)}|${born(input.girl)}` : `kundli|${born(input)}|${input.city?.name || ''}`);
const DAY = 24 * 3_600_000;

/** Until when this person may download this one again without paying, or null. */
export const unlockedUntil = (record) => (record?.unlockedAt && record.unlockedAt.getTime() + DAY > Date.now() ? new Date(record.unlockedAt.getTime() + DAY) : null);
export const findRecord = (customer, kind, input) => KundliRecord.findOne({ customer, key: keyOf(kind, input) }).select('unlockedAt').lean();

/** Free PDFs: how many the admin gives each person, and how many this one has left. */
export async function freeQuota(customer, pricing) {
  const total = pricing.tools.kundliPdf.freeDownloads || 0;
  const used = (await Customer.findById(customer).select('pdfFreeUsed').lean())?.pdfFreeUsed || 0;
  return { freeTotal: total, freeUsed: used, freeLeft: Math.max(0, total - used) };
}

/** Keeps what was just made. A failure here never takes the Kundli away from the person. */
export async function remember(customer, kind, input, more = {}, download) {
  const key = keyOf(kind, input);
  const title = kind === 'milan' ? `${input.boy.name || 'Male'} & ${input.girl.name || 'Female'}` : input.name || 'Kundli';
  try {
    // made again after the admin deleted it: it is a live record once more
    await KundliRecord.updateOne({ customer, key }, { $set: { kind, title, input, ...more }, $unset: { deletedAt: 1 }, ...(download && { $push: { downloads: { $each: [download], $slice: -50 } } }) }, { upsert: true });
  } catch (e) {
    console.error('kundli history not saved:', e.message);
  }
}

/** The language the person is reading it in, until a download fixes it. */
export async function noteLanguage(customer, kind, input, lang) {
  await KundliRecord.updateOne({ customer, key: keyOf(kind, input), pdfAt: null }, { $set: { pdfLang: lang } }, { timestamps: false }).catch(() => {});
}

// ---------- the person's own ----------
const mine = async (req) => {
  const r = /^[a-f\d]{24}$/i.test(req.params.id) && (await KundliRecord.findOne({ _id: req.params.id, customer: req.user.sub, deletedAt: null }).lean());
  if (!r) throw new ApiError(404, 'This Kundli was not found');
  return r;
};

export const saved = asyncHandler(async (req, res) => {
  const rows = await KundliRecord.find({ customer: req.user.sub, deletedAt: null }).select('kind title input updatedAt pdfAt').sort({ updatedAt: -1 }).limit(100).lean();
  sendResponse(res, 200, 'OK', rows);
});

/** Opens a saved one as it was: free, and no AI is asked again. */
export const savedOne = asyncHandler(async (req, res) => {
  const r = await mine(req);
  if (r.kind === 'milan') {
    const { boy, girl } = r.input;
    const m = matchKundli(boy, girl);
    return sendResponse(res, 200, 'OK', { kind: r.kind, input: r.input, result: { ...m, boy: { ...m.boy, name: boy.name }, girl: { ...m.girl, name: girl.name } } });
  }
  const k = buildKundli({ ...r.input, place: r.input.city });
  return sendResponse(res, 200, 'OK', { kind: r.kind, input: r.input, result: { name: r.input.name, ...detailedKundli(k, { ...r.input, place: r.input.city }), reading: r.reading || plainReading(k), ai: r.ai } });
});

export const forget = asyncHandler(async (req, res) => {
  await KundliRecord.deleteOne({ _id: (await mine(req))._id });
  sendResponse(res, 200, 'Deleted');
});

// ---------- admin ----------
/** One record with its download history and where the user stands on free downloads. */
export const recordOne = asyncHandler(async (req, res) => {
  const r = /^[a-f\d]{24}$/i.test(req.params.id) && (await KundliRecord.findById(req.params.id).populate('customer', 'name phone').lean());
  if (!r) throw new ApiError(404, 'Record not found');
  const pricing = await getPricing();
  const quota = r.customer ? await freeQuota(r.customer._id, pricing) : { freeTotal: 0, freeUsed: 0, freeLeft: 0 };
  sendResponse(res, 200, 'OK', { ...r, ...quota, price: toolPrice(pricing, 'kundliPdf'), freeAgainUntil: unlockedUntil(r) });
});

export const recordList = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const q = { deletedAt: req.query.deleted ? { $ne: null } : null };
  if (['kundli', 'milan'].includes(req.query.kind)) q.kind = req.query.kind;
  const text = String(req.query.search || '').trim();
  if (text) q.title = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const [items, total] = await Promise.all([
    KundliRecord.find(q).populate('customer', 'name phone').sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    KundliRecord.countDocuments(q),
  ]);
  sendResponse(res, 200, 'OK', { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

/** Delete only marks the record; restore takes the mark off, within the two days. */
const mark = (deleted) => asyncHandler(async (req, res) => {
  const change = deleted ? { $set: { deletedAt: new Date() } } : { $unset: { deletedAt: 1 } };
  const r = /^[a-f\d]{24}$/i.test(req.params.id) && (await KundliRecord.findByIdAndUpdate(req.params.id, change, { timestamps: false }));
  if (!r) throw new ApiError(404, 'Record not found');
  sendResponse(res, 200, deleted ? 'Deleted' : 'Restored', { id: req.params.id });
});
export const recordDelete = mark(true);
export const recordRestore = mark(false);

/** Removes it from the database now. Only for one already deleted, so a single tap can never lose a live record. */
export const recordPurge = asyncHandler(async (req, res) => {
  const r = /^[a-f\d]{24}$/i.test(req.params.id) && (await KundliRecord.findOneAndDelete({ _id: req.params.id, deletedAt: { $ne: null } }));
  if (!r) throw new ApiError(404, 'Record not found in the deleted list');
  sendResponse(res, 200, 'Deleted for good', { id: req.params.id });
});

/** The same PDF the person got, in the language they took it in. */
export const recordPdf = asyncHandler(async (req, res) => {
  const r = /^[a-f\d]{24}$/i.test(req.params.id) && (await KundliRecord.findById(req.params.id).lean());
  if (!r) throw new ApiError(404, 'Record not found');
  const { business } = await getPricing();
  const lang = reportLanguage(r.pdfLang || 'hi');
  const bytes = r.kind === 'milan'
    ? await milanPdf({ business, lang, match: matchKundli(r.input.boy, r.input.girl), ...r.input })
    : await detailedKundliPdf({ business, lang, kundli: buildKundli({ ...r.input, place: r.input.city }), name: r.input.name, place: r.input.city });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="kundli.pdf"' }).send(bytes);
});
