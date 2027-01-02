import { Subscription } from '../../modules/astrology/admin/models/subscription.model.js';

/**
 * The perks the app really enforces. A feature with one of these `key`s changes how the app behaves for subscribers;
 * a feature without a key is only a listed benefit that the team delivers by hand.
 * `value` is the number the perk needs; `best` says which one wins when a person holds two plans with the same perk.
 */
export const PERKS = [
  { key: 'consultation_discount', audience: 'user', name: 'Discount on consultations', description: 'Money off every chat, audio and video consultation', value: 10, best: 'max', max: 90 },
  { key: 'free_shipping', audience: 'user', name: 'Free delivery on shop orders', description: 'No delivery charge on any order' },
  { key: 'no_platform_fee', audience: 'user', name: 'No platform fee', description: 'The platform fee is removed from shop orders' },
  { key: 'member_badge', audience: 'user', name: 'Premium member tag', description: 'Astrologers see that you are a premium member' },
  { key: 'daily_horoscope', audience: 'user', name: 'Daily Horoscope', description: 'The full daily horoscope in the app and as a message every morning' },
  { key: 'smart_life', audience: 'user', name: 'Bhagya Darshan', description: 'Everything in Daily Horoscope, with the four meters, lucky direction, mantra and motivation' },
  { key: 'featured_home', audience: 'astrologer', name: 'Featured on the home screen', description: 'Shown first among the experts on the user home screen' },
  { key: 'priority_listing', audience: 'astrologer', name: 'Priority in astrologer list', description: 'Listed above other astrologers in the recommended order' },
  { key: 'premium_badge', audience: 'astrologer', name: 'Premium badge on profile', description: 'A Premium tag on your card and profile' },
  { key: 'reduced_commission', audience: 'astrologer', name: 'Lower platform commission', description: 'The platform keeps a smaller share of your consultations', value: 10, best: 'min', max: 100 },
  { key: 'client_broadcast', audience: 'astrologer', name: 'Broadcast messages to your clients', description: 'Send announcements to everyone who has consulted you (per day limit)', value: 2, best: 'max', max: 20 },
];
export const PERK_BY_KEY = Object.fromEntries(PERKS.map((p) => [p.key, p]));

const live = () => ({ status: 'active', startsAt: { $lte: new Date() }, expiresAt: { $gt: new Date() } });
const holder = (audience) => (audience === 'user' ? 'customer' : 'astrologer');

const merge = (perks, features = []) => {
  for (const f of features) {
    const def = PERK_BY_KEY[f.key];
    if (!def) continue;
    if (def.value === undefined) perks[f.key] = true;
    else {
      const v = Number(f.value) || 0;
      perks[f.key] = perks[f.key] === undefined ? v : Math[def.best](perks[f.key], v);
    }
  }
  return perks;
};

/** Perks one person has right now, e.g. { free_shipping: true, consultation_discount: 15 }. */
export const perksFor = async (audience, id) => {
  if (!id) return {};
  const subs = await Subscription.find({ ...live(), [holder(audience)]: id }).select('features').lean();
  return subs.reduce((perks, s) => merge(perks, s.features), {});
};

/** Does this customer have any plan running right now. */
export const isMember = async (customer) => Boolean(customer && (await Subscription.exists({ ...live(), audience: 'user', customer })));

/** Ids (as text) of the plans this customer has running right now. */
export const heldPlans = async (customer) => new Set((customer ? await Subscription.distinct('plan', { ...live(), audience: 'user', customer }) : []).map(String));

/** Ids of everyone who currently has this perk. */
export const holdersOf = async (key) => {
  const field = holder(PERK_BY_KEY[key].audience);
  return Subscription.distinct(field, { ...live(), 'features.key': key });
};

/** Adds `premium: true` to astrologer records whose plan includes the badge. */
export const markPremium = async (astrologers) => {
  const ids = new Set((await holdersOf('premium_badge')).map(String));
  for (const a of astrologers) a.premium = ids.has(String(a._id));
  return astrologers;
};

export const liveSubscriptionFilter = live;
