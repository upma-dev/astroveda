/** "Partner sketch": an AI pencil drawing of the future partner, described from the person's chart. Paid from the wallet. */
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { buildKundli } from '../../../utils/kundli.js';
import { partnerTraits } from '../../../utils/partnerTraits.js';
import { resolvePlace } from '../places.js';
import { config } from '../../../config/env.js';
import { getPricing, toolPrice } from '../../../core/pricing/pricing.service.js';
import { paidFor } from '../../../core/services/paidFor.js';
import { useToday } from '../../../core/services/dailyLimit.js';
import { savePrivate, readPrivate, ownerTag } from '../../../core/secure/privateFiles.js';
import { signScopedToken, readScopedToken } from '../../../core/auth/auth.middleware.js';
import { PartnerSketch } from '../partnerSketch.model.js';

export const sketchReady = () => Boolean(config.cloudflare.accountId && config.cloudflare.apiToken);

/** One drawing from Cloudflare Workers AI (FLUX.1 schnell). The person's name is never sent. */
export async function drawSketch(partner, look) {
  const prompt = `A hand-drawn graphite pencil portrait sketch on cream paper of a fictional young Indian ${partner === 'female' ? 'woman' : 'man'}, 26 years old, a youthful fresh face with smooth clear skin, with ${look}. Head and shoulders, facing the viewer, modest everyday clothes, light gentle shading without any wrinkles or lines on the face. An invented face that does not resemble any real or famous person. No text, no signature, no border.`;
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(config.cloudflare.accountId)}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
    method: 'POST',
    signal: AbortSignal.timeout(90_000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.cloudflare.apiToken}` },
    body: JSON.stringify({ prompt, steps: 4 }),
  });
  if (!res.ok) throw new Error(`image ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
  const data = await res.json();
  const image = data.result?.image || data.image;
  if (!image) throw new Error('image: no picture in the answer');
  return { buffer: Buffer.from(image, 'base64'), mime: 'image/jpeg' };
}

const view = async (doc) => {
  const { buffer, mime } = await readPrivate(doc.file);
  return { _id: doc._id, name: doc.name, partner: doc.partner, traits: doc.traits, image: `data:${mime};base64,${buffer.toString('base64')}` };
};

export const mine = asyncHandler(async (req, res) => {
  sendResponse(res, 200, 'OK', await PartnerSketch.find({ customer: req.user.sub }).select('name partner createdAt').sort({ createdAt: -1 }).limit(50).lean());
});

export const one = asyncHandler(async (req, res) => {
  const doc = /^[a-f\d]{24}$/i.test(req.params.id) && (await PartnerSketch.findOne({ _id: req.params.id, customer: req.user.sub }).lean());
  if (!doc) throw new ApiError(404, 'This sketch was not found');
  sendResponse(res, 200, 'OK', await view(doc));
});

const DOWNLOAD = 'sketch-download';

/**
 * A key to download one's own sketch, good for 10 minutes. The mobile app hands downloads to the phone, which cannot save
 * a picture written inside the page (data:) and does not send the login, so it needs an ordinary link that works by itself.
 */
export const downloadKey = asyncHandler(async (req, res) => {
  const doc = /^[a-f\d]{24}$/i.test(req.params.id) && (await PartnerSketch.findOne({ _id: req.params.id, customer: req.user.sub }).select('file').lean());
  if (!doc) throw new ApiError(404, 'This sketch was not found');
  sendResponse(res, 200, 'OK', { key: signScopedToken({ purpose: DOWNLOAD, sketch: String(doc._id) }, '10m'), fileName: `partner-sketch.${doc.file.split('.').pop()}` });
});

/** The picture as a file, for whoever has the key; no login. */
export const download = asyncHandler(async (req, res) => {
  const id = readScopedToken(req.params.key, DOWNLOAD)?.sketch;
  const doc = id && (await PartnerSketch.findById(id).select('file').lean());
  if (!doc) throw new ApiError(404, 'This link has expired. Please press Download again.');
  const { buffer, mime } = await readPrivate(doc.file);
  res.set({ 'Content-Type': mime, 'Content-Disposition': `attachment; filename="partner-sketch.${doc.file.split('.').pop()}"`, 'Cache-Control': 'private, no-store' }).send(buffer);
});

// one drawing at a time for each account, so a double tap is not charged twice
const drawing = new Set();

export const create = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 60);
  const dob = String(req.body?.dob || '').slice(0, 10);
  const time = String(req.body?.time || '').slice(0, 5);
  const partner = req.body?.partner;
  if (!['male', 'female'].includes(partner)) throw new ApiError(400, 'Choose whose sketch you want');
  const place = req.body?.place ? await resolvePlace(req.body.place) : null;
  if (req.body?.place && !place) throw new ApiError(400, 'Please choose the place of birth from the list');
  const k = buildKundli({ dob, time, place });
  if (!k) throw new ApiError(400, 'Please enter a valid date of birth (not in the future)');
  const adultFrom = new Date(dob);
  adultFrom.setFullYear(adultFrom.getFullYear() + 18);
  if (adultFrom > new Date()) throw new ApiError(400, 'Partner sketch is only for people aged 18 or above');

  const me = req.user.sub;
  const key = [dob, k.birth.time || '', place?.name || '', partner].join('|');
  const earlier = await PartnerSketch.findOne({ customer: me, key }).lean();
  if (earlier) return sendResponse(res, 200, 'OK', await view(earlier));

  const pricing = await getPricing();
  if (!pricing.tools.sketch.enabled || !sketchReady()) throw new ApiError(503, 'Partner sketch is not available right now.');
  if (drawing.has(me)) throw new ApiError(409, 'Your sketch is already being made. Please wait.');
  drawing.add(me);
  try {
    const doc = await paidFor(me, toolPrice(pricing, 'sketch'), `Partner sketch · ${name || 'no name'} · ${dob}`, 'The sketch could not be made.', async ({ amount, customer }) => {
      await useToday('sketch', me, 5);
      const { traits, look } = partnerTraits(k);
      const { buffer, mime } = await drawSketch(partner, look);
      const file = await savePrivate(buffer, mime, ownerTag(customer?.phone || ''));
      return PartnerSketch.create({ customer: me, key, name, partner, file, traits, amount });
    });
    sendResponse(res, 201, 'OK', await view(doc));
  } finally {
    drawing.delete(me);
  }
});
