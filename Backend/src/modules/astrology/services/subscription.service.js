import { SubscriptionFeature, SubscriptionPlan, Subscription } from '../admin/models/subscription.model.js';
import { Astrologer } from '../admin/models/astrologer.model.js';
import { PERKS } from '../../../core/services/entitlements.service.js';
import { readControl } from '../../../core/settings/appControl.js';

const UNIT_DAYS = { day: 1, month: 30, year: 365 };

/** The plan's validity as { value, unit }; older records only know a number of days. */
export const durationOf = (p) => (p.durationValue ? { value: p.durationValue, unit: p.durationUnit || 'day' } : { value: p.durationDays, unit: 'day' });
export const approxDays = (value, unit) => value * UNIT_DAYS[unit];

/** Calendar-correct: one month after 31 Jan is the end of February, not 3 March. */
export const addDuration = (from, value, unit) => {
  const d = new Date(from);
  if (unit === 'day') return new Date(d.getTime() + value * 86_400_000);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + value * (unit === 'year' ? 12 : 1));
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
};

const holderFilter = (s) => (s.audience === 'user' ? { customer: s.customer } : { astrologer: s.astrologer });

/** When a (re)activation should start and end: renewing a running plan adds time after it instead of overlapping. */
export const periodFor = async (sub) => {
  const running = await Subscription.findOne({ _id: { $ne: sub._id }, ...holderFilter(sub), plan: sub.plan, status: 'active', expiresAt: { $gt: new Date() } }).sort({ expiresAt: -1 }).select('expiresAt').lean();
  const startsAt = running ? running.expiresAt : new Date();
  const { value, unit } = durationOf(sub);
  return { startsAt, expiresAt: addDuration(startsAt, value, unit) };
};

/** The fields frozen on a subscription at the moment it is bought. `plan` must have its features populated. */
export const snapshotOf = (plan) => {
  const { value, unit } = durationOf(plan);
  return {
    audience: plan.audience || 'astrologer', plan: plan._id, planName: plan.name, price: plan.price,
    durationValue: value, durationUnit: unit, durationDays: approxDays(value, unit),
    features: [...plan.features].sort((a, b) => a.sortOrder - b.sortOrder).map((f) => ({ feature: f._id, name: f.name, price: f.price, key: f.key || '', value: f.value || 0 })),
  };
};

/** Active plans of one audience in the admin's order, each with its features and what they add up to. None while the admin has plans switched off. */
export const activePlans = async (audience) => {
  if (!(await readControl())[audience === 'user' ? 'userPlans' : 'astrologerPlans']) return [];
  const plans = await SubscriptionPlan.find({ active: true, audience }).populate({ path: 'features', match: { active: true }, select: 'name description price sortOrder key value' }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  for (const p of plans) {
    p.features.sort((a, b) => a.sortOrder - b.sortOrder);
    p.featuresTotal = p.features.reduce((n, f) => n + f.price, 0);
    Object.assign(p, { durationValue: durationOf(p).value, durationUnit: durationOf(p).unit });
  }
  return plans;
};

/** A person's own subscriptions, newest first, with finished ones reported as expired. The name and `videoUrl` are the plan's as they are now, so a change by the admin reaches people who already hold it. */
export const mySubscriptions = async (filter) => {
  const mine = await Subscription.find(filter).sort({ createdAt: -1 }).limit(20).lean();
  const now = Date.now();
  for (const s of mine) if (s.status === 'active' && s.expiresAt && new Date(s.expiresAt).getTime() < now) s.status = 'expired';
  const plans = new Map((await SubscriptionPlan.find({ _id: { $in: mine.map((s) => s.plan) } }).select('name videoUrl').lean()).map((p) => [String(p._id), p]));
  for (const s of mine) {
    const plan = plans.get(String(s.plan)); // none when the plan was deleted: the name it was bought under stays
    s.planName = plan?.name || s.planName;
    s.videoUrl = plan?.videoUrl || '';
  }
  return mine;
};

// the ready-made "Daily Horoscope" plan: the first feature makes the app send and show all five parts
const DAILY_PARTS = ['रोज का राशिफल', 'शुभ रंग और शुभ अंक', 'शुभ समय', 'क्या करें और क्या न करें', 'दिन का विशेष संदेश'];

// "Bhagya Darshan" (called "Smart Life" before; its key is still smart_life): everything of Daily Horoscope and these; again the first feature switches the parts on in the app
const SMART_PARTS = ['आज का Love Meter ❤️', 'आज का Career Meter 💼', 'आज का Money Meter 💰', 'आज का Health & Energy Meter', 'आज का Lucky Direction', 'आज का Lucky Mantra', 'व्यक्ति की राशि के अनुसार Daily Motivation'];

/** Made once, switched off: the admin checks the price and validity, then puts it on sale. */
const addPlan = async (order, { key, parts, name, tagline = '', price, include = [] }) => {
  if (await SubscriptionFeature.exists({ key })) return order;
  const features = await SubscriptionFeature.find({ audience: 'user', name: { $in: include } }).select('_id').lean();
  for (const [i, part] of parts.entries()) features.push(await SubscriptionFeature.create({ audience: 'user', key: i ? '' : key, name: part, price: 0, sortOrder: ++order }));
  const last = await SubscriptionPlan.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean();
  await SubscriptionPlan.create({ audience: 'user', name, tagline, price, durationValue: 1, durationUnit: 'month', durationDays: 30, features: features.map((f) => f._id), sortOrder: (last?.sortOrder ?? 0) + 1, active: false });
  return order;
};

/**
 * Run once at start-up: records made before there were user plans belong to astrologers, and every perk the app
 * enforces gets a ready-made feature so the admin only has to switch it on in a plan.
 */
export const prepareSubscriptions = async () => {
  for (const Model of [SubscriptionFeature, SubscriptionPlan, Subscription]) {
    await Model.collection.updateMany({ audience: { $exists: false } }, { $set: { audience: 'astrologer' } });
  }
  // plans and subscriptions made before month / year validity were counted in days
  for (const Model of [SubscriptionPlan, Subscription]) {
    await Model.collection.updateMany({ durationValue: { $exists: false } }, [{ $set: { durationValue: '$durationDays', durationUnit: 'day' } }]);
  }
  // partners registered before vendors existed are astrologers
  await Astrologer.collection.updateMany({ accountType: { $exists: false } }, { $set: { accountType: 'astrologer' } });
  // auto messages used to be features; they have their own tab now
  const old = await SubscriptionFeature.find({ key: { $in: ['user_messages', 'astro_messages'] } }).distinct('_id');
  if (old.length) {
    await SubscriptionPlan.updateMany({}, { $pull: { features: { $in: old } } });
    await SubscriptionFeature.deleteMany({ _id: { $in: old } });
  }
  // the ₹51 plan has an astrology name now; a name the admin typed is left alone
  const oldName = { $in: ['Smart Life Plan', 'Smart Life'] };
  await SubscriptionPlan.updateMany({ audience: 'user', name: oldName }, { $set: { name: 'Bhagya Darshan' } });
  await SubscriptionFeature.updateMany({ key: 'smart_life', name: oldName }, { $set: { name: 'Bhagya Darshan' } });
  await Subscription.updateMany({ audience: 'user', planName: oldName }, { $set: { planName: 'Bhagya Darshan' } });
  let order = (await SubscriptionFeature.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean())?.sortOrder ?? 0;
  order = await addPlan(order, { key: 'daily_horoscope', parts: DAILY_PARTS, name: 'Daily Horoscope', price: 21 });
  order = await addPlan(order, { key: 'smart_life', parts: SMART_PARTS, name: 'Bhagya Darshan', tagline: '₹21 की सभी सुविधाएँ, साथ में 7 और', price: 51, include: DAILY_PARTS });
  for (const p of PERKS) {
    if (await SubscriptionFeature.exists({ key: p.key })) continue;
    await SubscriptionFeature.create({ audience: p.audience, key: p.key, value: p.value ?? 0, name: p.name, description: p.description, price: 0, sortOrder: ++order });
  }
};
