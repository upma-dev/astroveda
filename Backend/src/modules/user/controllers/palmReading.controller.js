/** Palm reading: the app's main AI (AI_*, Gemini by default) reads a photo of the palm. The photo is not kept. */
import { createHash } from 'node:crypto';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { config } from '../../../config/env.js';
import { getPricing, toolPrice } from '../../../core/pricing/pricing.service.js';
import { paidFor } from '../../../core/services/paidFor.js';
import { useToday } from '../../../core/services/dailyLimit.js';
import { PalmReading } from '../palmReading.model.js';

export const palmReady = () => Boolean(config.aiApiKey);

const SYSTEM = 'You are Samadhan AI, a kind palmist in the Indian tradition. If the picture does not clearly show the open palm of a human hand with its lines visible, answer with exactly NO_PALM and nothing else. Otherwise describe what you see and what palmistry says about it: heart line, head line, life line, fate line (say so if it is not visible) and the mounts, then a short summary. Use **bold** headings and short paragraphs, under 300 words, in clear English. No predictions about death, illness or lifespan, no medical, legal or financial advice, and nothing about who the person is. End with one line that palmistry is guidance, not a certainty.';

// only the main AI: the backup models may not read pictures
export async function readPalm(file, hand) {
  const res = await fetch(`${config.aiBaseUrl}/chat/completions`, {
    method: 'POST',
    signal: AbortSignal.timeout(60_000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.aiApiKey}` },
    body: JSON.stringify({
      model: config.aiModel,
      max_tokens: 2048,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: [{ type: 'text', text: `This is my ${hand} palm.` }, { type: 'image_url', image_url: { url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}` } }] },
      ],
    }),
  });
  if (res.status === 429) throw new ApiError(503, 'Today\'s palm readings are over. Please try again later.');
  if (!res.ok) throw new Error(`palm ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
  const text = (await res.json()).choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('palm: empty answer');
  if (text.includes('NO_PALM')) throw new ApiError(422, 'The palm could not be seen clearly. Take a photo of your open hand in good light.');
  return text;
}

export const mine = asyncHandler(async (req, res) => {
  sendResponse(res, 200, 'OK', await PalmReading.find({ customer: req.user.sub }).select('hand reading createdAt').sort({ createdAt: -1 }).limit(20).lean());
});

// one reading at a time for each account, so a double tap is not charged twice
const reading = new Set();

export const create = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Take a photo of your palm');
  const hand = req.body?.hand;
  if (!['left', 'right'].includes(hand)) throw new ApiError(400, 'Choose the left or right hand');
  const me = req.user.sub;
  const key = `${hand}|${createHash('sha256').update(req.file.buffer).digest('hex')}`;
  const earlier = await PalmReading.findOne({ customer: me, key }).lean();
  if (earlier) return sendResponse(res, 200, 'OK', earlier);

  const pricing = await getPricing();
  if (!pricing.tools.palm.enabled || !palmReady()) throw new ApiError(503, 'Palm reading is not available right now.');
  if (reading.has(me)) throw new ApiError(409, 'Your palm is already being read. Please wait.');
  reading.add(me);
  try {
    const doc = await paidFor(me, toolPrice(pricing, 'palm'), 'Palm reading', 'The palm could not be read.', async ({ amount }) => {
      await useToday('palm', me, 5); // counts wrong photos too
      return PalmReading.create({ customer: me, key, hand, amount, reading: await readPalm(req.file, hand) });
    });
    sendResponse(res, 201, 'OK', doc);
  } finally {
    reading.delete(me);
  }
});
