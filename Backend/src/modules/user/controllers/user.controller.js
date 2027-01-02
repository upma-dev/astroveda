import { PartnerSketch } from '../partnerSketch.model.js';
import { PalmReading } from '../palmReading.model.js';
import { KundliRecord } from '../kundliRecord.model.js';
import { ProductReview } from '../../ecommerce/admin/models/catalog.model.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { moonSign } from '../../../utils/jyotish.js';
import { CUSTOM_KEY } from '../../../core/settings/signupConfig.js';
import { config } from '../../../config/env.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { Astrologer } from '../../astrology/admin/models/astrologer.model.js';
import { AstroCategory } from '../../astrology/admin/models/astroCategory.model.js';
import { Booking } from '../../astrology/admin/models/booking.model.js';
import { Dispute } from '../../astrology/admin/models/dispute.model.js';
import { Horoscope, AstroReport, AstroService } from '../../astrology/admin/models/astroContent.model.js';
import { Transaction } from '../../astrology/admin/models/finance.model.js';
import { Banner } from '../../astrology/admin/models/marketing.model.js';
import { ProductCategory, Product } from '../../ecommerce/admin/models/catalog.model.js';
import { Order } from '../../ecommerce/admin/models/order.model.js';
import { createBooking, cancelBooking, reviewBooking, freeChatOffer, busyAstrologerIds } from '../../astrology/services/booking.service.js';
import { extendSession, finishSession } from '../../astrology/services/session.service.js';
import { getPricing, ratePerMinute, discountedRate, quoteService } from '../../../core/pricing/pricing.service.js';
import mongoose from 'mongoose';
import { SubscriptionPlan, Subscription } from '../../astrology/admin/models/subscription.model.js';
import { sweepMessages, reportFor } from '../../../core/notifications/daily.service.js';
import { englishOf } from '../../../core/notifications/horoscope.service.js';
// DELIVERY BOY (OFF): import { zoneFor } from '../../delivery/delivery.service.js';
import { servicesFor, vipAccess } from '../../astrology/services/vipServices.js';
import { activePlans, mySubscriptions, snapshotOf, periodFor } from '../../astrology/services/subscription.service.js';
import { perksFor, holdersOf, markPremium } from '../../../core/services/entitlements.service.js';
import { notify } from '../../../core/notifications/notify.js';
import crypto from 'node:crypto';
import { PaymentOrder } from '../paymentOrder.model.js';
import { createRazorpayOrder, razorpayReady, razorpayKeyId, signatureIsValid } from '../../../core/payments/razorpay.js';
import { productDetail, reviewProduct, publicSeller } from '../../ecommerce/services/review.service.js';
import { placeOrders, applyOrderStatus, quoteCart, availableCoupons } from '../../ecommerce/services/order.service.js';
import { shortcutAccess } from '../shortcuts.js';
import { AiMessage } from '../aiMessage.model.js';
import { AiUsage } from '../aiUsage.model.js';
import { Setting } from '../../../core/settings/setting.model.js';
import { creditWallet, debitWallet, logTransaction } from '../../../core/services/wallet.service.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (v) => (typeof v === 'string' ? v : '');
const page = (req, def = 20) => {
  const p = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || def));
  return { p, limit, skip: (p - 1) * limit };
};

/** Adds `busy: true` to astrologers who are in a live consultation right now. */
const markBusy = async (items) => {
  const busy = await busyAstrologerIds(items.map((a) => a._id));
  for (const a of items) a.busy = busy.has(String(a._id));
  return items;
};

const PUBLIC_ASTRO = 'name imageUrl category experience languages bio consultationCharge rating totalConsultations isOnline availability servicesOffered';

// ---------- profile ----------
/** One of the person's bookings: the waiting screen asks this when a live message is missed. */
export const myBooking = asyncHandler(async (req, res) => {
  const b = /^[a-f\d]{24}$/i.test(req.params.id) && (await Booking.findOne({ _id: req.params.id, customer: req.user.sub }).select('status mode bookingId cancelReason startedAt').lean());
  if (!b) throw new ApiError(404, 'Booking not found');
  sendResponse(res, 200, 'OK', { ...b, link: b.mode === 'chat' ? `/user/chat/${b._id}` : '/user/astrology/sessions' });
});

export const getMe = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await Customer.findById(req.user.sub)));

export const updateMe = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const set = {};
  for (const k of ['name', 'email', 'city', 'dob', 'birthTime', 'birthPlace']) if (typeof b[k] === 'string') set[k] = b[k].trim().slice(0, 120);
  if (set.dob && !(/^\d{4}-\d{2}-\d{2}$/.test(set.dob) && set.dob >= '1900-01-01' && set.dob <= new Date().toISOString().slice(0, 10))) throw new ApiError(400, 'Please choose your date of birth again: the year is not right');
  if (['male', 'female', 'other', ''].includes(b.gender)) set.gender = b.gender;
  if (typeof b.photoUrl === 'string') set.photoUrl = /^(\/|https?:\/\/)/.test(b.photoUrl.trim()) ? b.photoUrl.trim().slice(0, 300) : '';
  if (Array.isArray(b.familyMembers)) {
    set.familyMembers = b.familyMembers.slice(0, 15).filter((m) => str(m.name).trim()).map((m) => ({ name: str(m.name).trim().slice(0, 80), relation: str(m.relation).slice(0, 30), gender: ['male', 'female', 'other'].includes(m.gender) ? m.gender : '', dob: str(m.dob).slice(0, 10), birthTime: str(m.birthTime).slice(0, 5), birthPlace: str(m.birthPlace).slice(0, 120) }));
  }
  if (Array.isArray(b.addresses)) {
    set.addresses = b.addresses.slice(0, 10).map((a) => ({ label: str(a.label).slice(0, 30), line: str(a.line).slice(0, 200), city: str(a.city).slice(0, 60), pincode: str(a.pincode).slice(0, 10) }));
  }
  if (Array.isArray(b.interests)) set.interests = [...new Set(b.interests.map((x) => str(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 12);
  if (typeof b.language === 'string') set.language = b.language.trim().slice(0, 30);
  if (b.extraAnswers && typeof b.extraAnswers === 'object' && !Array.isArray(b.extraAnswers)) {
    // only answers to custom_* questions, as short strings: nothing else can be written through here
    for (const [k, v] of Object.entries(b.extraAnswers).slice(0, 20)) if (CUSTOM_KEY.test(k) && typeof v === 'string') set[`extraAnswers.${k}`] = v.trim().slice(0, 200);
  }
  if (set.name === '') throw new ApiError(400, 'Name cannot be empty');
  sendResponse(res, 200, 'Profile saved', await Customer.findByIdAndUpdate(req.user.sub, { $set: set }, { new: true, runValidators: true }));
});

/**
 * Deletes the account the way the user sees it: personal details, photo, addresses, family and AI chats are erased and the mobile number
 * is freed so it can sign up again. Bookings, orders and payments stay (anonymised) because the shop and the astrologers need them for their accounts.
 */
export const deleteMe = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== 'DELETE') throw new ApiError(400, 'Type DELETE to confirm');
  const id = req.user.sub;
  if (await Booking.exists({ customer: id, status: { $in: ['pending', 'accepted'] } })) throw new ApiError(409, 'You have a consultation in progress. Finish or cancel it before deleting your account.');
  if (await Order.exists({ customer: id, status: { $in: ['placed', 'confirmed', 'shipped', 'return_requested'] } })) throw new ApiError(409, 'You have an order on its way. Please wait for it to be delivered before deleting your account.');
  await Customer.updateOne({ _id: id }, { $set: { name: 'Deleted user', phone: `deleted-${id}`, email: '', gender: '', dob: '', birthTime: '', birthPlace: '', city: '', photoUrl: '', addresses: [], familyMembers: [], interests: [], language: '', extraAnswers: {}, status: 'deleted' } });
  await Promise.all([KundliRecord.deleteMany({ customer: id }), PartnerSketch.deleteMany({ customer: id }), PalmReading.deleteMany({ customer: id }), AiMessage.deleteMany({ customer: id }), AiUsage.deleteMany({ customer: id })]);
  sendResponse(res, 200, 'Your account has been deleted');
});

// ---------- home / discovery ----------
// one image per home shortcut, and below a name and a switch for each, set by the admin (Admin > Astrology > Home Icons & Images)
export const TILE_KEYS = ['kundli', 'milan', 'rashifal', 'predictions', 'ai'].map((k) => `tile_${k}`);
// the Specials cards: partner sketch, palm reading, mole meanings
const SPECIAL_IMAGES = ['sketchImage', 'palmImage', 'moleImage'];
const SPECIAL_TEXT = ['specialsTitle', 'sketchTitle', 'sketchText', 'sketchButton', 'palmTitle', 'palmText', 'palmButton', 'moleTitle', 'moleSubtitle', 'moleText', 'moleButton', ...SPECIAL_IMAGES];
const TOOLS = ['kundli', 'milan', 'rashifal', 'predictions'];
const HOME_TEXT = [...TILE_KEYS, ...TOOLS.map((k) => `name_${k}`), ...SPECIAL_TEXT, 'aiQuestions', 'popupImage', 'popupTitle', 'popupHeading', 'popupButton', 'plansTitle', 'servicesTitle', 'expertsTitle', 'dailyTitle', 'dailyImage', 'dailyLink'];
const HOME_FLAGS = [...TOOLS.map((k) => `show_${k}`), 'showPlans', 'showServices', 'showDaily', 'showExperts', 'showStore', 'showTools', 'showAi', 'showSlider', 'showCallChat', 'showPopup', 'showYearly', 'showSketch', 'showPalm', 'showMole'];
/** Whitelists what the admin's "Home screen" settings expose to the app (text, an image path and on/off switches). */
const publicHomeConfig = (v = {}) => {
  const out = {};
  for (const k of HOME_TEXT) out[k] = typeof v[k] === 'string' ? v[k].slice(0, 300) : '';
  for (const k of HOME_FLAGS) out[k] = v[k] !== false && v[k] !== 'false';
  for (const k of ['dailyImage', 'popupImage', ...TILE_KEYS, ...SPECIAL_IMAGES]) if (out[k] && !/^(\/|https?:\/\/)/.test(out[k])) out[k] = '';
  return out;
};
/** For the sketch, palm and mole screens: the admin's card words, and the mole list when the admin saved one. */
export const specials = asyncHandler(async (_req, res) => {
  const [home, moles] = await Promise.all(['astrology.home', 'astrology.moles'].map((key) => Setting.findOne({ key }).lean()));
  const config = publicHomeConfig(home?.value);
  sendResponse(res, 200, 'OK', { cards: Object.fromEntries(SPECIAL_TEXT.map((k) => [k, config[k]])), moles: cleanMoles(moles?.value) });
});
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const cleanMoles = (v) => {
  const areas = (Array.isArray(v?.areas) ? v.areas : []).slice(0, 12).map((a) => ({
    name: clip(a?.name, 40),
    spots: (Array.isArray(a?.spots) ? a.spots : []).slice(0, 60).map((s) => ({ place: clip(s?.place, 80), male: clip(s?.male, 400), female: clip(s?.female, 400) })).filter((s) => s.place),
  })).filter((a) => a.name && a.spots.length);
  return areas.length ? { areas, note: clip(v?.note, 400) } : null;
};

/** What the admin changed on the home "Panchang, Reports & Astrology" tiles: name, picture, hidden, group. Admin > Astrology > Home tiles. */
export const topicConfig = asyncHandler(async (_req, res) => {
  const v = (await Setting.findOne({ key: 'astrology.topics' }).lean())?.value?.topics || {};
  const out = {};
  for (const [key, t] of Object.entries(v).slice(0, 200)) {
    if (!/^[a-z0-9-]{1,40}$/.test(key) || !t || typeof t !== 'object') continue;
    const img = typeof t.imageUrl === 'string' ? t.imageUrl.slice(0, 300) : '';
    out[key] = {
      label: typeof t.label === 'string' ? t.label.trim().slice(0, 40) : '',
      imageUrl: /^(\/|https?:\/\/)/.test(img) ? img : '',
      active: t.active !== false,
      group: typeof t.group === 'string' ? t.group.slice(0, 20) : '',
      note: typeof t.note === 'string' ? t.note.trim().slice(0, 600) : '',
      extraTitle: typeof t.extraTitle === 'string' ? t.extraTitle.trim().slice(0, 80) : '',
      extraText: typeof t.extraText === 'string' ? t.extraText.trim().slice(0, 2000) : '',
    };
  }
  sendResponse(res, 200, 'OK', out);
});

export const home = asyncHandler(async (req, res) => {
  const me = await Customer.findById(req.user.sub).select('dob birthTime walletBalance').lean();
  const sign = moonSign(me?.dob, me?.birthTime);
  const [freeChat, { ai }, plans, mySubs, shortcuts] = await Promise.all([freeChatOffer(req.user.sub), getPricing(), activePlans('user'), mySubscriptions({ customer: req.user.sub }), shortcutAccess(req.user.sub)]);
  const now = new Date();
  const activePlanIds = mySubs.filter((s) => s.status === 'active' && s.startsAt <= now).map((s) => String(s.plan));
  const [services, banners, categories, topAstrologers, shopCategories, myHoroscopes, featuredProducts, reports, homeSetting] = await Promise.all([
    servicesFor(req.user.sub, { type: 'Consultation' }),
    Banner.find({ active: true }).sort({ sortOrder: 1 }).limit(10).lean(),
    AstroCategory.find({ active: true }).sort({ name: 1 }).lean(),
    topExperts(),
    ProductCategory.find({ active: true, parent: null }).sort({ name: 1 }).lean(),
    // only the signed-in user's own sign, newest entry per period
    sign ? Horoscope.find({ sign }).sort({ publishDate: -1 }).lean() : Promise.resolve([]),
    Product.find({ active: true, approval: 'approved', stock: { $gt: 0 } }).select('name price mrp imageUrl category sellerType vendorName').populate('category', 'name').sort({ createdAt: -1 }).limit(6).lean(),
    AstroReport.find({ active: true }).sort({ purchases: -1 }).limit(6).lean(),
    Setting.findOne({ key: 'astrology.home' }).lean(),
  ]);
  const pick = (period) => englishOf(myHoroscopes.find((h) => h.period === period));
  const myHoroscope = sign && !shortcuts.daily?.locked ? { sign, daily: pick('daily'), weekly: pick('weekly'), monthly: pick('monthly') } : null;
  await addOffer(topAstrologers);
  sendResponse(res, 200, 'OK', { shortcuts, services, banners, categories, topAstrologers, shopCategories, myHoroscope, needsDob: !sign, featuredProducts: featuredProducts.map(publicSeller), reports, homeConfig: publicHomeConfig(homeSetting?.value), walletBalance: me?.walletBalance ?? 0, plans, activePlanIds, freeChat, ai: { enabled: ai.enabled, dailyFree: ai.dailyFree, freeMinutes: ai.freeMinutes } });
});

/** "View All" of the services on the home screen: every active one, with the categories to group them by. */
export const services = asyncHandler(async (req, res) => {
  const [list, categories, homeSetting] = await Promise.all([servicesFor(req.user.sub), AstroCategory.find({ active: true }).select('name').sort({ name: 1 }).lean(), Setting.findOne({ key: 'astrology.home' }).lean()]);
  sendResponse(res, 200, 'OK', { services: list, categories, title: publicHomeConfig(homeSetting?.value).servicesTitle || '' });
});

/** Six experts for the home screen: those whose plan features them come first. */
async function topExperts() {
  const q = { status: 'approved', accountType: { $ne: 'vendor' } };
  const find = (extra, limit) => Astrologer.find({ ...q, ...extra }).select(PUBLIC_ASTRO).sort({ isOnline: -1, rating: -1 }).limit(limit).lean();
  const ids = await holdersOf('featured_home');
  const featured = ids.length ? await find({ _id: { $in: ids } }, 6) : [];
  const rest = featured.length < 6 ? await find({ _id: { $nin: featured.map((a) => a._id) } }, 6 - featured.length) : [];
  return markBusy(await markPremium([...featured, ...rest]));
}

/** Banners for one side of the app: ?section=shop (e-commerce + home) or astrology (astrology + home). */
export const banners = asyncHandler(async (req, res) => {
  const placements = req.query.section === 'shop' ? ['ecommerce', 'home'] : ['astrology', 'home'];
  sendResponse(res, 200, 'OK', await Banner.find({ active: true, placement: { $in: placements } }).sort({ sortOrder: 1 }).limit(10).lean());
});

/** During an admin offer every card shows the usual rate struck through and `offerRate` beside it. */
const addOffer = async (astrologers) => {
  const { consultation } = await getPricing();
  if (!(consultation.offerPercent > 0)) return;
  for (const a of astrologers) if (a.consultationCharge > 0) a.offerRate = discountedRate(a.consultationCharge, consultation.offerPercent);
};

// The "what do you need help with" chips on the Astrologers screen. The admin makes and changes them (Admin > Astrology > Consult Chips);
// until then these are shown. `keywords` are looked for in an astrologer's category, services and bio.
export const DEFAULT_CONCERNS = [
  ['love', '❤️', 'Love', 'love, relationship, romance'], ['marriage', '💍', 'Marriage', 'marriage, vivah, kundli milan, matchmaking'], ['career', '💼', 'Career', 'career, job, profession'],
  ['business', '🤝', 'Business', 'business, vyapar, trade'], ['education', '📚', 'Education', 'education, study, student, exam'], ['health', '💗', 'Health', 'health, medical, wellness'],
  ['finance', '📶', 'Finance', 'finance, money, wealth, investment'], ['pregnancy', '🤰', 'Pregnancy', 'pregnan, child, santan, baby'], ['legal', '⚖️', 'Legal', 'legal, court, law'],
  ['property', '🏠', 'Property & Vastu', 'property, vastu, real estate, home'], ['travel', '✈️', 'Travel & Abroad', 'travel, abroad, foreign, visa'], ['numerology', '🔢', 'Numerology', 'numerolog'],
  ['tarot', '🃏', 'Tarot', 'tarot'], ['palmistry', '🖐️', 'Palmistry', 'palm'], ['lalkitab', '📕', 'Lal Kitab', 'lal kitab'], ['vedic', '🪔', 'Vedic', 'vedic, jyotish'],
  ['kp', '🧭', 'KP', 'kp , krishnamurti'], ['remedies', '💎', 'Remedies', 'remed, upay, gemstone, ratna, puja'],
].map(([key, emoji, label, keywords]) => ({ key, emoji, label, keywords, active: true }));
const concernList = async () => {
  const saved = (await Setting.findOne({ key: 'astrology.concerns' }).lean())?.value?.items;
  if (!Array.isArray(saved)) return DEFAULT_CONCERNS;
  return saved.slice(0, 60).filter((c) => c && /^[a-z0-9-]{1,40}$/.test(c.key) && String(c.label || '').trim() && c.active !== false).map((c) => ({
    key: c.key, emoji: String(c.emoji || '').slice(0, 8), label: String(c.label).trim().slice(0, 40), keywords: String(c.keywords || '').slice(0, 300),
  }));
};
export const listAstrologers = asyncHandler(async (req, res) => {
  const { p, limit, skip } = page(req);
  const q = { status: 'approved', accountType: { $ne: 'vendor' } };
  if (str(req.query.category)) q.category = str(req.query.category);
  // a service from the home screen: astrologers who offer it, plus those of its category
  const service = str(req.query.service);
  // a VIP service or category without a plan: the screen shows how to get it instead of the astrologers
  if (service || q.category) {
    const access = await vipAccess(req.user.sub);
    if (access.isLocked(service) || access.isLockedCategory(q.category)) return sendResponse(res, 200, 'OK', { items: [], total: 0, page: 1, pages: 1, locked: true });
  }
  if (service) {
    const svc = await AstroService.findOne({ name: service, active: true }).select('category').lean();
    q.$and = [{ $or: [{ servicesOffered: service }, ...(svc?.category ? [{ category: svc.category }] : [])] }];
  }
  if (['1', 'true'].includes(str(req.query.online))) q.isOnline = true;
  if (str(req.query.language)) q.languages = new RegExp(escapeRegex(str(req.query.language)), 'i');
  if (str(req.query.search).trim()) {
    const rx = new RegExp(escapeRegex(str(req.query.search).trim()), 'i');
    q.$or = [{ name: rx }, { category: rx }, { languages: rx }];
  }
  const concern = str(req.query.topic) && (await concernList()).find((c) => c.key === str(req.query.topic));
  if (concern) {
    const words = concern.keywords.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
    const rx = new RegExp((words.length ? words : [concern.label.toLowerCase()]).map(escapeRegex).join('|'), 'i');
    q.$and = [...(q.$and || []), { $or: [{ category: rx }, { servicesOffered: rx }, { bio: rx }] }];
  }
  const sorts = { rating: { rating: -1 }, price_low: { consultationCharge: 1 }, price_high: { consultationCharge: -1 }, experience: { experience: -1 } };
  const sort = sorts[req.query.sort];
  const fields = service ? `${PUBLIC_ASTRO} servicePrices` : PUBLIC_ASTRO;
  const projection = Object.fromEntries(fields.split(' ').map((k) => [k, 1]));
  // "Recommended": online first, then plans with priority listing, then rating
  const find = sort
    ? Astrologer.find(q).select(fields).sort(sort).skip(skip).limit(limit).lean()
    : Astrologer.aggregate([{ $match: q }, { $addFields: { boost: { $in: ['$_id', await holdersOf('priority_listing')] } } }, { $sort: { isOnline: -1, boost: -1, rating: -1, _id: 1 } }, { $skip: skip }, { $limit: limit }, { $project: projection }]);
  const [items, total] = await Promise.all([find, Astrologer.countDocuments(q)]);
  await markPremium(items);
  await markBusy(items);
  await addOffer(items);
  if (service) {
    const pricing = await getPricing();
    for (const a of items) {
      const own = a.servicesOffered?.includes(service) && a.servicePrices?.find((p) => p.name === service && p.price > 0);
      if (own) a.serviceTotal = quoteService(pricing, own.price).total;
      delete a.servicePrices;
    }
    // those who have set a price for this service come first, so the user can compare
    items.sort((a, z) => Number(Boolean(z.serviceTotal)) - Number(Boolean(a.serviceTotal)));
  }
  sendResponse(res, 200, 'OK', { items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getAstrologer = asyncHandler(async (req, res) => {
  const a = await Astrologer.findOne({ _id: req.params.id, status: 'approved', accountType: { $ne: 'vendor' } }).select(`${PUBLIC_ASTRO} servicePrices`).lean();
  if (!a) throw new ApiError(404, 'Astrologer not found');
  // the price the user will really pay per minute, in each mode (the admin's rate wins over the astrologer's own)
  const pricing = await getPricing();
  const member = (await perksFor('user', req.user.sub)).consultation_discount || 0;
  const offer = pricing.consultation.offerPercent;
  const off = Math.max(member, offer);
  a.busy = (await busyAstrologerIds([a._id])).size > 0;
  a.freeChat = await freeChatOffer(req.user.sub);
  a.rates = Object.fromEntries(['chat', 'audio', 'video'].map((m) => [m, { enabled: pricing.consultation[m].enabled, perMinute: discountedRate(ratePerMinute(pricing, a, m), off), fullPerMinute: ratePerMinute(pricing, a, m), minMinutes: pricing.consultation[m].minMinutes }]));
  a.memberDiscount = member > offer ? member : 0;
  a.offerPercent = offer >= member ? offer : 0;
  // one final price per service (charge + platform fee + GST), worked out here; the parts are shown on the bill
  a.serviceMinutes = pricing.service.minutes;
  const access = await vipAccess(req.user.sub);
  a.services = (a.servicePrices || []).filter((p) => p.price > 0 && a.servicesOffered?.includes(p.name)).map((p) => ({ name: p.name, total: quoteService(pricing, p.price).total, vip: access.isVip(p.name), locked: access.isLocked(p.name) }));
  delete a.servicePrices;
  await markPremium([a]);
  a.gstPercent = pricing.consultation.gstPercent;
  a.gstInclusive = pricing.consultation.gstInclusive;
  const reviews = await Booking.find({ astrologer: a._id, rating: { $ne: null } }).populate('customer', 'name').sort({ updatedAt: -1 }).limit(10).select('rating review customer updatedAt').lean();
  sendResponse(res, 200, 'OK', { ...a, reviews });
});

export const meta = asyncHandler(async (_req, res) => {
  const [categories, languages] = await Promise.all([AstroCategory.find({ active: true }).sort({ name: 1 }).lean(), Astrologer.distinct('languages', { status: 'approved' })]);
  const set = new Set(languages.flatMap((l) => l.split(',').map((x) => x.trim()).filter(Boolean)));
  sendResponse(res, 200, 'OK', { categories, languages: [...set].sort(), concerns: (await concernList()).map(({ key, emoji, label }) => ({ key, emoji, label })) });
});

// ---------- subscription (users): paid from the wallet, starts at once ----------
export const subscriptionPlans = asyncHandler(async (req, res) => {
  const [plans, mine, customer] = await Promise.all([activePlans('user'), mySubscriptions({ customer: req.user.sub }), Customer.findById(req.user.sub).select('walletBalance').lean()]);
  const now = new Date();
  sendResponse(res, 200, 'OK', { plans, mine, current: mine.filter((s) => s.status === 'active' && s.startsAt <= now), balance: customer?.walletBalance ?? 0 });
});

/** Today's report for people whose plan has the Daily Horoscope or Smart Life perk, in Hindi with ?lang=hi and in English otherwise. `report` is null until the date of birth is known. */
export const dailyHoroscope = asyncHandler(async (req, res) => {
  const perks = await perksFor('user', req.user.sub);
  const smart = Boolean(perks.smart_life); // includes everything of Daily Horoscope
  const active = smart || Boolean(perks.daily_horoscope);
  const me = active && (await Customer.findById(req.user.sub).select('dob birthTime').lean());
  sendResponse(res, 200, 'OK', { active, report: active ? await reportFor(me, new Date(), smart, req.query.lang === 'hi' ? 'hi' : 'en') : null });
});

export const buySubscription = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.body?.planId)) throw new ApiError(400, 'Choose a plan');
  const plan = await SubscriptionPlan.findOne({ _id: req.body.planId, active: true, audience: 'user' }).populate({ path: 'features', match: { active: true }, select: 'name price sortOrder key value' }).lean();
  if (!plan) throw new ApiError(404, 'This plan is no longer available');
  const customer = await Customer.findById(req.user.sub);
  if (plan.price > 0) await debitWallet(customer._id, plan.price);
  let sub;
  try {
    const draft = new Subscription({ ...snapshotOf(plan), customer: customer._id, customerName: customer.name, status: 'active' });
    Object.assign(draft, await periodFor(draft));
    sub = await draft.save();
  } catch (e) {
    if (plan.price > 0) await creditWallet(customer._id, plan.price); // never keep money for a plan that was not given
    throw e;
  }
  if (plan.price > 0) await logTransaction({ module: 'astrology', customer: customer._id, customerName: customer.name, type: 'subscription', method: 'wallet', amount: plan.price, status: 'success', reference: plan.name });
  const until = sub.expiresAt.toLocaleDateString('en-IN');
  await notify({ role: 'USER', id: customer._id, type: 'subscription', title: 'Subscription activated', body: `${plan.name} is active until ${until}`, hi: { title: 'सब्सक्रिप्शन चालू हो गया', body: `${plan.name} ${until} तक चालू है` }, link: '/user/plans' });
  await notify({ role: 'ADMIN', type: 'subscription', title: 'User subscribed', body: `${customer.name}: ${plan.name} (₹${plan.price})`, link: '/admin/astrology/subscriptions?tab=subscribers' });
  sweepMessages(); // any "when the plan starts" message goes out now
  sendResponse(res, 201, 'Plan activated', sub);
});

// ---------- consultations ----------
export const bookConsultation = asyncHandler(async (req, res) => {
  const b = req.body || {};
  sendResponse(res, 201, 'Booking requested', await createBooking({ customerId: req.user.sub, astrologerId: b.astrologerId, mode: b.mode, scheduledAt: b.scheduledAt, durationMinutes: b.durationMinutes, serviceName: typeof b.serviceName === 'string' ? b.serviceName : '' }));
});

export const myBookings = asyncHandler(async (req, res) => {
  const { p, limit, skip } = page(req);
  const q = { customer: req.user.sub };
  if (str(req.query.status)) q.status = str(req.query.status);
  const [items, total] = await Promise.all([Booking.find(q).populate('astrologer', 'name category').sort({ scheduledAt: -1 }).skip(skip).limit(limit).lean(), Booking.countDocuments(q)]);
  // whether a refund was asked for, and what became of it
  const asked = new Map((await Dispute.find({ booking: { $in: items.map((b) => b._id) } }).select('booking status').lean()).map((d) => [String(d.booking), d.status]));
  for (const b of items) b.refund = asked.get(String(b._id)) || null;
  sendResponse(res, 200, 'OK', { items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});

/** The person asks for their money back on a finished session. It goes to the admin (Disputes), who refunds or rejects it. */
export const requestRefund = asyncHandler(async (req, res) => {
  const reason = str(req.body?.reason).trim().slice(0, 500);
  if (reason.length < 5) throw new ApiError(400, 'Please tell us what went wrong');
  const b = /^[a-f\d]{24}$/i.test(req.params.id) && (await Booking.findOne({ _id: req.params.id, customer: req.user.sub }).populate('astrologer', 'name'));
  if (!b) throw new ApiError(404, 'Booking not found');
  if (b.status !== 'completed') throw new ApiError(409, 'A refund can be asked for once the session is complete');
  if (!(b.amount > 0)) throw new ApiError(409, 'Nothing was paid for this session, so there is nothing to refund');
  const hours = (await getPricing()).session.refundHours;
  if (!(hours > 0) || Date.now() - new Date(b.updatedAt).getTime() > hours * 3_600_000) throw new ApiError(409, hours > 0 ? `Refunds can be asked for within ${hours} hours of the session` : 'Refund requests are not open right now');
  if (await Dispute.exists({ booking: b._id, status: { $in: ['open', 'refunded'] } })) throw new ApiError(409, 'A refund was already asked for on this session');
  const me = await Customer.findById(req.user.sub).select('name').lean();
  const d = await Dispute.create({ booking: b._id, customer: req.user.sub, reason, amount: b.amount });
  await notify({ role: 'ADMIN', type: 'dispute', title: 'Refund request', body: `${me?.name || 'A user'} asks for ₹${b.amount} back on ${b.bookingId} (${b.astrologer?.name || 'astrologer'}): ${reason.slice(0, 120)}`, link: '/admin/astrology/disputes' });
  sendResponse(res, 201, 'Refund request sent. We will tell you as soon as it is reviewed.', { _id: d._id, status: d.status });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const reason = str(req.body?.reason).trim().slice(0, 200);
  if (!reason) throw new ApiError(400, 'Please tell us why you are cancelling');
  // a session that already started is ended (no refund), not cancelled
  const started = await Booking.exists({ _id: req.params.id, customer: req.user.sub, status: 'accepted', startedAt: { $lte: new Date() } });
  if (started) throw new ApiError(409, 'This session has already started. Use "End session" instead.');
  sendResponse(res, 200, 'Booking cancelled and refunded to wallet', await cancelBooking(req.params.id, { customer: req.user.sub }, ['pending', 'accepted'], reason));
});

export const extendMyBooking = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Time added. You can continue.', await extendSession(req.user.sub, req.params.id, req.body?.minutes)));

/** The user ends the session (after the time is over or earlier). A reason is asked so the admin learns what went wrong. */
export const endMyBooking = asyncHandler(async (req, res) => {
  const reason = str(req.body?.reason).trim().slice(0, 120);
  if (!reason) throw new ApiError(400, 'Please tell us why you are ending the session');
  sendResponse(res, 200, 'Session ended. Your bill is on its way.', await finishSession({ bookingId: req.params.id, filter: { customer: req.user.sub }, endedBy: 'user', reason, comment: str(req.body?.comment).trim() }));
});

export const pricing = asyncHandler(async (_req, res) => {
  const p = await getPricing();
  sendResponse(res, 200, 'OK', { consultation: p.consultation, session: p.session, shop: p.shop });
});

export const rateBooking = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Thanks for your feedback', await reviewBooking(req.params.id, req.user.sub, req.body?.rating, req.body?.review)));

// ---------- wallet ----------
export const wallet = asyncHandler(async (req, res) => {
  const me = await Customer.findById(req.user.sub).select('walletBalance');
  const { p, limit, skip } = page(req, 15);
  const q = { customer: req.user.sub };
  const [items, total] = await Promise.all([Transaction.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Transaction.countDocuments(q)]);
  sendResponse(res, 200, 'OK', { balance: me.walletBalance, transactions: items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)), testMode: config.allowTestPayments && !razorpayReady(), payOnline: razorpayReady(), topup: (await getPricing()).wallet });
});

export const topUp = asyncHandler(async (req, res) => {
  // with real payment set up, the free "test" credit must never be reachable
  if (razorpayReady()) throw new ApiError(400, 'Please add money with the Pay button');
  if (!config.allowTestPayments) throw new ApiError(501, 'Online payment gateway (Razorpay) is not configured yet');
  const amount = Math.floor(Number(req.body?.amount));
  const { wallet: limits } = await getPricing();
  if (!(amount >= limits.minTopup && amount <= limits.maxTopup)) throw new ApiError(400, `Amount must be between ₹${limits.minTopup} and ₹${limits.maxTopup.toLocaleString('en-IN')}`);
  const me = await Customer.findById(req.user.sub);
  await creditWallet(me._id, amount);
  await logTransaction({ module: 'astrology', customer: me._id, customerName: me.name, type: 'wallet_topup', method: 'razorpay', amount, status: 'success', reference: 'TEST-MODE' });
  await notify({ role: 'ADMIN', type: 'payment', title: 'Wallet top-up', body: `${me.name} added ₹${amount}`, link: '/admin/astrology/transactions' });
  sendResponse(res, 200, `₹${amount} added (test mode)`, { balance: me.walletBalance + amount });
});

/** Step 1 of adding money: the amount is checked here and fixed in an order; the app then opens Razorpay's window with it. */
export const walletOrder = asyncHandler(async (req, res) => {
  const amount = Math.floor(Number(req.body?.amount));
  const { wallet: limits } = await getPricing();
  if (!(amount >= limits.minTopup && amount <= limits.maxTopup)) throw new ApiError(400, `Amount must be between ₹${limits.minTopup} and ₹${limits.maxTopup.toLocaleString('en-IN')}`);
  const me = await Customer.findById(req.user.sub).select('name phone email').lean();
  const order = await createRazorpayOrder({ amountPaise: amount * 100, receipt: `wal_${crypto.randomBytes(6).toString('hex')}`, notes: { customer: String(req.user.sub), purpose: 'wallet_topup' } });
  await PaymentOrder.create({ orderId: order.orderId, customer: req.user.sub, amount });
  sendResponse(res, 200, 'OK', { orderId: order.orderId, amount: order.amount, currency: order.currency, keyId: razorpayKeyId(), name: me?.name || '', phone: me?.phone || '', email: me?.email || '' });
});

/** Step 2: Razorpay's window returned the three values. Only a matching signature adds money, and only once. */
export const walletVerify = asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  if (![orderId, paymentId, signature].every((v) => typeof v === 'string' && v)) throw new ApiError(400, 'Payment details are missing');
  if (!signatureIsValid({ orderId, paymentId, signature })) throw new ApiError(400, 'Payment could not be verified. If money was deducted it will be refunded by your bank.');
  // paid exactly once: the first request flips created -> paid, any repeat finds nothing
  const order = await PaymentOrder.findOneAndUpdate({ orderId, customer: req.user.sub, purpose: 'wallet', status: 'created' }, { $set: { status: 'paid', paymentId, paidAt: new Date() } }, { new: true });
  if (!order) {
    const done = await PaymentOrder.exists({ orderId, customer: req.user.sub, purpose: 'wallet', status: 'paid' });
    if (done) return sendResponse(res, 200, 'Already added', { balance: (await Customer.findById(req.user.sub).select('walletBalance').lean()).walletBalance });
    throw new ApiError(404, 'This payment was not found');
  }
  const me = await Customer.findById(req.user.sub);
  await creditWallet(me._id, order.amount);
  await logTransaction({ module: 'astrology', customer: me._id, customerName: me.name, type: 'wallet_topup', method: 'razorpay', amount: order.amount, status: 'success', reference: paymentId });
  await notify({ role: 'ADMIN', type: 'payment', title: 'Wallet top-up', body: `${me.name} added ₹${order.amount}`, link: '/admin/astrology/transactions' });
  sendResponse(res, 200, `₹${order.amount} added`, { balance: me.walletBalance + order.amount });
});

// ---------- shop ----------
export const shopCategories = asyncHandler(async (_req, res) =>
  sendResponse(res, 200, 'OK', await ProductCategory.find({ active: true }).populate('parent', 'name').sort({ name: 1 }).lean()));

export const listProducts = asyncHandler(async (req, res) => {
  const { p, limit, skip } = page(req, 12);
  const q = { active: true, approval: 'approved' };
  if (str(req.query.category)) q.category = str(req.query.category);
  if (str(req.query.search).trim()) q.name = new RegExp(escapeRegex(str(req.query.search).trim()), 'i');
  const [items, total] = await Promise.all([
    Product.find(q).select('-vendorId -sku').populate('category', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(q),
  ]);
  sendResponse(res, 200, 'OK', { items: items.map(publicSeller), total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const getProduct = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await productDetail(req.params.id, req.user.sub)));

export const addProductReview = asyncHandler(async (req, res) => {
  await reviewProduct(req.params.id, req.user.sub, req.body?.rating, req.body?.text, req.body?.images);
  sendResponse(res, 201, 'Thanks for your review', await productDetail(req.params.id, req.user.sub));
});

export const cartQuote = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await quoteCart({ items: req.body?.items, paymentMethod: req.body?.paymentMethod, customerId: req.user.sub, couponCode: req.body?.couponCode, lat: req.body?.lat, lng: req.body?.lng })));

/** Whether the store's own delivery boys cover a pincode. */
export const serviceable = asyncHandler(async (req, res) => {
  // DELIVERY BOY (OFF): no own riders, so no area is marked as "fast local delivery"
  // const zone = await zoneFor({ pincode: /^\d{6}$/.test(str(req.query.pincode)) ? req.query.pincode : '', lat: req.query.lat, lng: req.query.lng });
  // sendResponse(res, 200, 'OK', { zone: zone?.name || '' });
  sendResponse(res, 200, 'OK', { zone: '' });
});

export const coupons = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await availableCoupons()));

/** Online payment for a shop order, step 1: the total is worked out here (never taken from the app) and Razorpay's window is opened for it. */
export const shopPayOrder = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const q = await quoteCart({ items: b.items, paymentMethod: 'online', customerId: req.user.sub, couponCode: b.couponCode, lat: b.address?.lat, lng: b.address?.lng });
  if (q.needsLocation) throw new ApiError(400, 'Mark your delivery location so the delivery charge can be calculated');
  if (!b.address?.line?.trim()) throw new ApiError(400, 'Delivery address is required');
  const amount = Math.round(q.total * 100) / 100;
  const me = await Customer.findById(req.user.sub).select('name phone email').lean();
  const order = await createRazorpayOrder({ amountPaise: Math.round(amount * 100), receipt: `shop_${crypto.randomBytes(6).toString('hex')}`, notes: { customer: String(req.user.sub), purpose: 'shop' } });
  await PaymentOrder.create({ orderId: order.orderId, customer: req.user.sub, purpose: 'shop', amount, payload: { items: b.items, address: b.address, couponCode: b.couponCode } });
  sendResponse(res, 200, 'OK', { orderId: order.orderId, amount: order.amount, currency: order.currency, keyId: razorpayKeyId(), name: me?.name || '', phone: me?.phone || '', email: me?.email || '' });
});

/**
 * Step 2: Razorpay took the money. The signature is checked, then the order is placed as paid. If it cannot be placed (the
 * price changed, an item sold out), the money goes to the person's wallet at once, so nothing is ever lost.
 */
export const shopPayVerify = asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  if (![orderId, paymentId, signature].every((v) => typeof v === 'string' && v)) throw new ApiError(400, 'Payment details are missing');
  if (!signatureIsValid({ orderId, paymentId, signature })) throw new ApiError(400, 'Payment could not be verified. If money was deducted it will be refunded by your bank.');
  const pay = await PaymentOrder.findOneAndUpdate({ orderId, customer: req.user.sub, purpose: 'shop', status: 'created' }, { $set: { status: 'paid', paymentId, paidAt: new Date() } }, { new: true });
  if (!pay) {
    if (await PaymentOrder.exists({ orderId, customer: req.user.sub, purpose: 'shop', status: 'paid' })) throw new ApiError(409, 'This payment was already used for an order');
    throw new ApiError(404, 'This payment was not found');
  }
  const toWallet = async (why) => {
    const me = await Customer.findById(req.user.sub);
    await creditWallet(me._id, pay.amount);
    await logTransaction({ module: 'ecommerce', customer: me._id, customerName: me.name, type: 'refund', method: 'razorpay', amount: pay.amount, status: 'refunded', reference: paymentId });
    throw new ApiError(409, `${why} Your payment of ₹${pay.amount} has been added to your wallet.`);
  };
  // the price may have moved between paying and now: check before placing, so an order is never placed for less than it costs
  try {
    const now = await quoteCart({ items: pay.payload.items, paymentMethod: 'online', customerId: req.user.sub, couponCode: pay.payload.couponCode, lat: pay.payload.address?.lat, lng: pay.payload.address?.lng });
    if (Math.abs(Math.round(now.total * 100) / 100 - pay.amount) > 0.01) return toWallet('The price changed while you were paying, so the order was not placed.');
  } catch (e) {
    return toWallet(`${e.message || 'The order could not be placed.'}`.replace(/\.?$/, '.'));
  }
  let orders;
  try {
    orders = await placeOrders({ customerId: req.user.sub, ...pay.payload, paymentMethod: 'online', paidOnline: true });
  } catch (e) {
    return toWallet(`${e.message || 'The order could not be placed.'}`.replace(/\.?$/, '.'));
  }
  sendResponse(res, 201, 'Order placed', orders);
});

export const checkout = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const orders = await placeOrders({ customerId: req.user.sub, items: b.items, address: b.address, paymentMethod: b.paymentMethod, couponCode: b.couponCode });
  sendResponse(res, 201, 'Order placed', orders);
});

const withReviewed = async (customer, orders) => {
  const done = new Set((await ProductReview.find({ customer, product: { $in: orders.flatMap((o) => o.items.map((i) => i.product)) } }).select('product').lean()).map((r) => String(r.product)));
  return orders.map((o) => ({ ...o, reviewed: o.items.map((i) => String(i.product)).filter((id) => done.has(id)) }));
};

// what the customer may still do with an order (admin: Shop GST & Delivery)
const orderRights = async () => {
  const { shop } = await getPricing();
  const before = shop.cancelUntil === 'placed' ? ['placed'] : ['placed', 'confirmed'];
  const cancel = [...(shop.cancelBeforeShip ? before : []), ...(shop.cancelShipped ? ['shipped'] : [])];
  return (o) => Object.assign(o, { canCancel: cancel.includes(o.status), canReturn: shop.returnsEnabled });
};

export const myOrders = asyncHandler(async (req, res) => {
  const { p, limit, skip } = page(req);
  const q = { customer: req.user.sub };
  const [items, total] = await Promise.all([Order.find(q).select('+deliveryCode').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Order.countDocuments(q)]);
  items.forEach(await orderRights());
  sendResponse(res, 200, 'OK', { items: await withReviewed(req.user.sub, items), total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });
});

export const myOrder = asyncHandler(async (req, res) => {
  const order = mongoose.isValidObjectId(req.params.id) && (await Order.findOne({ _id: req.params.id, customer: req.user.sub }).lean());
  if (!order) throw new ApiError(404, 'Order not found');
  (await orderRights())(order);
  sendResponse(res, 200, 'OK', (await withReviewed(req.user.sub, [order]))[0]);
});

const ownOrder = async (req) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user.sub });
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
};

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await ownOrder(req);
  if (!(await orderRights())({ status: order.status }).canCancel) throw new ApiError(409, 'This order can no longer be cancelled');
  sendResponse(res, 200, 'Order cancelled', await applyOrderStatus(order, { status: 'cancelled' }, { byCustomer: true }));
});

export const returnMyOrder = asyncHandler(async (req, res) => {
  const reason = str(req.body?.reason).trim();
  if (!reason) throw new ApiError(400, 'Please tell us why you want to return this order');
  sendResponse(res, 200, 'Return requested', await applyOrderStatus(await ownOrder(req), { status: 'return_requested', returnReason: reason }));
});
