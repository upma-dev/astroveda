import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { AppFeedback } from '../appFeedback.model.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { notify } from '../../../core/notifications/notify.js';

const TAGS = ['Accurate', 'Easy to use', 'Beautiful design', 'Fast', 'Helpful astrologers', 'Good value'];

/** The person's own rating of the app, if they gave one (so the pop-up is not shown again). */
export const mine = asyncHandler(async (req, res) => {
  const r = await AppFeedback.findOne({ customer: req.user.sub }).select('rating comment tags updatedAt').lean();
  sendResponse(res, 200, 'OK', r || null);
});

export const rateApp = asyncHandler(async (req, res) => {
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Please choose 1 to 5 stars');
  const comment = String(req.body?.comment || '').trim().slice(0, 600);
  const tags = (Array.isArray(req.body?.tags) ? req.body.tags : []).filter((t) => TAGS.includes(t)).slice(0, 6);
  const source = String(req.body?.source || 'kundli').slice(0, 30);
  await AppFeedback.updateOne({ customer: req.user.sub }, { $set: { rating, comment, tags, source } }, { upsert: true });
  const me = await Customer.findById(req.user.sub).select('name').lean();
  await notify({ role: 'ADMIN', type: 'review', title: `App rated ${rating}★`, body: `${me?.name || 'A user'}: ${comment.slice(0, 100)}`, link: '/admin/astrology/app-ratings' }).catch(() => {});
  sendResponse(res, 200, 'Thank you for your feedback');
});
