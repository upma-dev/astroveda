import { makeCrud } from '../../../../utils/crud.js';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { sendResponse } from '../../../../utils/response.js';
import { notify } from '../../../../core/notifications/notify.js';
import { PERK_BY_KEY } from '../../../../core/services/entitlements.service.js';
import { SIGNS, predictionFor } from '../../../../utils/jyotish.js';
import { Horoscope } from '../models/astroContent.model.js';
import { sendDue, sweepMessages, indiaNow } from '../../../../core/notifications/daily.service.js';
import { RASHI } from '../../../../core/notifications/daily.content.js';
import { THEMES } from '../../../../core/notifications/broadcast.service.js';
import { AutoMessage } from '../models/autoMessage.model.js';
import { isOwnVideo } from '../../../uploads/upload.controller.js';
import { approxDays, periodFor } from '../../services/subscription.service.js';
import { SubscriptionFeature, SubscriptionPlan, Subscription, AUDIENCES, DURATION_UNITS } from '../models/subscription.model.js';

const ORDER = { sortOrder: 1, createdAt: 1 };

/** New features / plans go to the end of the list unless the admin gives an order number. */
const appendByDefault = (crud, Model) => {
  const create = crud.create;
  crud.create = asyncHandler(async (req, res, next) => {
    const given = req.body?.sortOrder;
    if (given === undefined || given === null || given === '') {
      const last = await Model.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean();
      req.body = { ...(req.body || {}), sortOrder: (last?.sortOrder ?? 0) + 1 };
    }
    return create(req, res, next);
  });
  return crud;
};

/** Runs `check` on the record as it will be after this create / update (an update may send only one field). */
const validated = (crud, Model, check) => {
  for (const op of ['create', 'update']) {
    const run = crud[op];
    crud[op] = asyncHandler(async (req, res, next) => {
      const existing = op === 'update' ? await Model.findById(req.params.id).lean() : null;
      req.body = { ...(req.body || {}) };
      await check({ ...existing, ...req.body }, req.body, existing);
      return run(req, res, next);
    });
  }
  return crud;
};

export const features = validated(appendByDefault(makeCrud(SubscriptionFeature, { search: ['name'], filters: ['active', 'audience'], sort: ORDER }), SubscriptionFeature), SubscriptionFeature, async (next, body) => {
  if (!next.key) return;
  const perk = PERK_BY_KEY[next.key];
  if (!perk) throw new ApiError(400, 'Unknown app feature');
  body.audience = perk.audience; // an app feature only makes sense for the people it was built for
  if (perk.value !== undefined && !(Number(next.value) > 0 && Number(next.value) <= perk.max)) throw new ApiError(400, `"${perk.name}" needs a number from 1 to ${perk.max}`);
});

const removeFeature = features.remove;
features.remove = asyncHandler(async (req, res, next) => {
  if (await SubscriptionPlan.exists({ features: req.params.id })) throw new ApiError(409, 'A plan includes this feature. Switch it off in that plan first.');
  return removeFeature(req, res, next);
});

/** Benefits typed straight into the plan form, one per line: each becomes a listed feature (or reuses the one with that name). Returns their ids. */
const benefitIds = async (text, audience) => {
  const names = [...new Set(String(text).split('\n').map((l) => l.trim()).filter(Boolean))];
  if (names.length > 30) throw new ApiError(400, 'Write up to 30 benefits at a time');
  const long = names.find((n) => n.length > 80);
  if (long) throw new ApiError(400, `Keep each benefit within 80 letters: "${long.slice(0, 40)}…"`);
  let order = (await SubscriptionFeature.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean())?.sortOrder ?? 0;
  const ids = [];
  for (const name of names) {
    const known = await SubscriptionFeature.findOne({ audience, name, key: '', active: true }).select('_id').lean();
    ids.push(String((known || (await SubscriptionFeature.create({ audience, name, sortOrder: ++order })))._id));
  }
  return ids;
};

export const plans = validated(appendByDefault(makeCrud(SubscriptionPlan, { search: ['name'], filters: ['active', 'audience'], sort: ORDER, populate: [{ path: 'features', select: 'name price sortOrder key value' }] }), SubscriptionPlan), SubscriptionPlan, async (next, body, existing) => {
  const audience = next.audience || 'astrologer';
  if (!AUDIENCES.includes(audience)) throw new ApiError(400, 'Choose who the plan is for');
  if (body.videoUrl && !isOwnVideo(body.videoUrl)) throw new ApiError(400, 'Upload the plan video here instead of using a link');
  if ('durationValue' in body || 'durationUnit' in body) {
    const value = Math.floor(Number(next.durationValue));
    const unit = next.durationUnit || 'day';
    if (!(value >= 1 && value <= 3650) || !DURATION_UNITS.includes(unit)) throw new ApiError(400, 'Enter how long the plan is valid');
    Object.assign(body, { durationValue: value, durationUnit: unit, durationDays: approxDays(value, unit) });
  }
  if (Array.isArray(body.features) && body.features.length) {
    // a feature already in the plan that was deleted or made for the other side is dropped instead of blocking the save
    const ok = await SubscriptionFeature.find({ _id: { $in: body.features }, audience }).select('_id').lean();
    const allowed = new Set(ok.map((f) => String(f._id)));
    const old = new Set((existing?.features || []).map(String));
    if (body.features.some((id) => !allowed.has(String(id)) && !old.has(String(id)))) throw new ApiError(400, 'Some features are not meant for this kind of plan');
    body.features = body.features.filter((id) => allowed.has(String(id)));
  }
  if (body.newBenefits) body.features = [...new Set([...(body.features || existing?.features || []).map(String), ...(await benefitIds(body.newBenefits, audience))])];
  delete body.newBenefits;
});

// A plan is never deleted while someone holds it; deactivating hides it from new buyers.
const removePlan = plans.remove;
plans.remove = asyncHandler(async (req, res, next) => {
  if (await Subscription.exists({ plan: req.params.id, $or: [{ status: 'requested' }, { status: 'active', expiresAt: { $gt: new Date() } }] })) throw new ApiError(409, 'People are using this plan. Switch it off instead of deleting it.');
  return removePlan(req, res, next);
});

export const subscriptions = makeCrud(Subscription, { search: ['astrologerName', 'customerName', 'planName'], filters: ['status', 'audience'], sort: { createdAt: -1 } });
const listSubs = subscriptions.list;
subscriptions.list = asyncHandler(async (req, res, next) => {
  await Subscription.updateMany({ status: 'active', expiresAt: { $lt: new Date() } }, { $set: { status: 'expired' } });
  return listSubs(req, res, next);
});

const tell = (sub, title, body, hi) =>
  notify({ role: sub.audience === 'user' ? 'USER' : 'VENDOR', id: sub.audience === 'user' ? sub.customer : sub.astrologer, type: 'subscription', title, body, hi, link: sub.audience === 'user' ? '/user/plans' : '/vendor/subscription' });

// ---------- auto messages ----------
export const autoMessages = validated(makeCrud(AutoMessage, { search: ['title'], filters: ['active'], populate: [{ path: 'plans', select: 'name audience' }] }), AutoMessage, async (next, body) => {
  if ((next.kind || 'own') === 'own' && !String(next.body || '').trim()) throw new ApiError(400, 'Write the message');
  if (!next.plans?.length) throw new ApiError(400, 'Switch on at least one plan for this message');
  if (body.theme && !THEMES.includes(body.theme)) body.theme = '';
  if (body.rashis !== undefined) body.rashis = Array.isArray(body.rashis) ? body.rashis.filter((r) => Object.hasOwn(RASHI, r)) : [];
});

export const sendMessageNow = asyncHandler(async (req, res) => {
  const sent = await sendDue(new Date(), { messageId: req.params.id, force: true });
  if (!sent) throw new ApiError(409, 'Nobody to send to: no one is on these plans, the message is switched off, or they already got it this way today');
  sendResponse(res, 200, `Sent to ${sent}`, { sent });
});

/** What the "Predict" button shows: today's calculated prediction for a rashi (the admin's own horoscope wins). */
export const predictRashi = asyncHandler(async (req, res) => {
  if (!SIGNS.includes(req.params.sign)) throw new ApiError(400, 'Unknown rashi');
  const calculated = predictionFor(req.params.sign);
  const own = await Horoscope.findOne({ sign: req.params.sign, period: 'daily', publishDate: indiaNow().day }).select('content').lean();
  sendResponse(res, 200, 'OK', { ...calculated, text: own?.content || calculated.text });
});

export const activate = asyncHandler(async (req, res) => {
  const sub = await Subscription.findById(req.params.id);
  if (!sub) throw new ApiError(404, 'Subscription not found');
  if (sub.status === 'active' && sub.expiresAt > new Date()) throw new ApiError(409, 'Already active');
  Object.assign(sub, await periodFor(sub), { status: 'active' });
  await sub.save();
  await tell(sub, 'Subscription activated', `${sub.planName} is active until ${sub.expiresAt.toLocaleDateString('en-IN')}`, { title: 'सब्सक्रिप्शन चालू हो गया', body: `${sub.planName} ${sub.expiresAt.toLocaleDateString('en-IN')} तक चालू है` });
  sweepMessages(); // any "when the plan starts" message goes out now
  sendResponse(res, 200, 'Subscription activated', sub);
});

export const reject = asyncHandler(async (req, res) => {
  const sub = await Subscription.findOneAndUpdate({ _id: req.params.id, status: 'requested' }, { $set: { status: 'rejected' } }, { new: true });
  if (!sub) throw new ApiError(409, 'Only a requested subscription can be rejected');
  await tell(sub, 'Subscription not activated', `${sub.planName} request was declined. Please contact support.`, { title: 'सब्सक्रिप्शन चालू नहीं हुआ', body: `${sub.planName} का अनुरोध स्वीकार नहीं हुआ। कृपया सपोर्ट से संपर्क करें।` });
  sendResponse(res, 200, 'Request rejected', sub);
});
