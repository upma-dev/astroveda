import mongoose from 'mongoose';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { AstroCategory } from '../../astrology/admin/models/astroCategory.model.js';
import { Astrologer } from '../../astrology/admin/models/astrologer.model.js';
import { Booking } from '../../astrology/admin/models/booking.model.js';
import { Payout } from '../../astrology/admin/models/finance.model.js';
import { AstroService } from '../../astrology/admin/models/astroContent.model.js';
import { Setting } from '../../../core/settings/setting.model.js';
import { Product, ProductCategory, cleanVariants, variantStock } from '../../ecommerce/admin/models/catalog.model.js';
import { Order } from '../../ecommerce/admin/models/order.model.js';
import { emitTo } from '../../../realtime/socket.js';
import { announceBusy } from '../../astrology/services/session.service.js';
import { cancelBooking, completeBooking, isInstant } from '../../astrology/services/booking.service.js';
import { startCall } from '../../calls/call.service.js';
import { applyOrderStatus } from '../../ecommerce/services/order.service.js';
import { notify } from '../../../core/notifications/notify.js';
import { PushToken } from '../../../core/notifications/push.js';
import { broadcastPresence } from '../../../realtime/socket.js';
import { hasLoginSelfie, useSwitchSelfie } from '../../selfie/selfie.js';
import { pointOf } from '../../delivery/delivery.service.js';
import { cleanPartnerProfile, flattenKyc } from '../partnerProfile.js';
import { SubscriptionPlan, Subscription } from '../../astrology/admin/models/subscription.model.js';
import { activePlans, mySubscriptions, snapshotOf } from '../../astrology/services/subscription.service.js';
import { perksFor } from '../../../core/services/entitlements.service.js';
import { AUDIENCE_RESOLVERS, deliver } from '../../../core/notifications/broadcast.service.js';
import { PushNotification } from '../../astrology/admin/models/marketing.model.js';
import { postBirthDetails } from '../../chat/birthMessage.js';
import { buildKundli, plainReading } from '../../../utils/kundli.js';
import { resolvePlace } from '../../user/places.js';

const str = (v) => (typeof v === 'string' ? v : '');
const paged = (req, def = 20) => {
  const p = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || def));
  return { p, limit, skip: (p - 1) * limit };
};
const shape = (items, total, p, limit) => ({ items, total, page: p, pages: Math.max(1, Math.ceil(total / limit)) });

/** The signed-in vendor. Orders / products / bookings are only touched when approved. */
const me = async (req) => {
  const v = await Astrologer.findById(req.user.sub);
  if (!v) throw new ApiError(401, 'Account not found');
  return v;
};
const approvedMe = async (req) => {
  const v = await me(req);
  if (v.status !== 'approved') throw new ApiError(403, 'Your profile is awaiting admin approval');
  if (v.accountType !== 'vendor' && !(await hasLoginSelfie(req.user))) throw new ApiError(428, 'Take your login selfie first');
  return v;
};

/** Vendors and astrologers can both sell products (once approved); every listing is reviewed by the admin. */
const vendorAccount = approvedMe;

// ---------- profile ----------
export const getMe = asyncHandler(async (req, res) => {
  const v = await me(req);
  const selfieRequired = v.accountType !== 'vendor' && !(await hasLoginSelfie(req.user));
  sendResponse(res, 200, 'OK', { ...v.toObject(), selfieRequired });
});

/**
 * Removes a partner account (by the partner, or by the admin). Refused while a consultation, an order or money is still
 * open. Personal and KYC details are erased; past bookings and bills stay, pointing at "Deleted partner".
 */
export const erasePartner = async (v) => {
  if (await Booking.exists({ astrologer: v._id, status: { $in: ['pending', 'accepted'] } })) throw new ApiError(409, 'A consultation is still in progress. Finish or reject it before deleting the account.');
  if (await Order.exists({ vendorId: v._id, status: { $in: ['placed', 'confirmed', 'shipped', 'return_requested'] } })) throw new ApiError(409, 'Some orders are not delivered yet. Complete them before deleting the account.');
  if (await Payout.exists({ vendorId: v._id, status: 'pending', payable: { $gt: 0 } })) throw new ApiError(409, 'Some earnings are not paid yet. Settle them before deleting the account.');
  await Astrologer.collection.updateOne({ _id: v._id }, {
    $set: { name: 'Deleted partner', phone: `deleted-${v._id}`, email: '', bio: '', languages: '', imageUrl: '', city: '', lat: null, lng: null, servicesOffered: [], servicePrices: [], availability: [], certifications: [], documents: [], requestedCharge: null, isOnline: false, status: 'deleted' },
    $unset: { kyc: '' },
  });
  await Promise.all([Product.updateMany({ vendorId: v._id }, { active: false }), PushToken.deleteMany({ user: v._id })]);
  broadcastPresence(v._id, false);
};

export const deleteMe = asyncHandler(async (req, res) => {
  if (req.body?.confirm !== 'DELETE') throw new ApiError(400, 'Type DELETE to confirm');
  const v = await me(req);
  await erasePartner(v);
  await notify({ role: 'ADMIN', type: 'astrologer', title: 'Partner deleted their account', body: `${v.name} (${v.accountType})`, link: '/admin/astrology/astrologers' });
  sendResponse(res, 200, 'Your account has been deleted');
});

export const updateMe = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const set = cleanPartnerProfile(b);
  if (typeof b.isOnline === 'boolean') set.isOnline = b.isOnline;
  const spot = pointOf(b.lat, b.lng);
  if (spot) [set.lat, set.lng] = spot;
  if (set.isOnline) await approvedMe(req); // can only go online once approved
  if (set.kyc) set.kyc.verified = false; // changed KYC is checked again by the admin
  // astrologers prove it is them each time the Online switch actually changes
  if (typeof set.isOnline === 'boolean') {
    const v = await me(req);
    if (v.accountType !== 'vendor' && v.isOnline !== set.isOnline) await useSwitchSelfie(v._id, b.selfieId, set.isOnline ? 'online' : 'offline');
  }
  const saved = await Astrologer.findByIdAndUpdate(req.user.sub, { $set: flattenKyc(set) }, { new: true, runValidators: true });
  if (typeof b.isOnline === 'boolean') broadcastPresence(req.user.sub, saved.isOnline);
  if (set.requestedCharge !== undefined) await notify({ role: 'ADMIN', type: 'astrologer', title: 'Price change requested', body: `${saved.name}: ₹${set.requestedCharge}/min`, link: '/admin/astrology/astrologers' });
  sendResponse(res, 200, 'Profile saved', saved);
});

export const astroCategories = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await AstroCategory.find({ active: true }).select('name').sort({ name: 1 }).lean()));

export const serviceOptions = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await AstroService.find({ active: true }).select('name type').sort({ name: 1 }).lean()));

// ---------- dashboard ----------
export const dashboard = asyncHandler(async (req, res) => {
  const v = await me(req);
  const [pending, upcoming, payouts, products, ordersToProcess] = await Promise.all([
    Booking.countDocuments({ astrologer: v._id, status: 'pending' }),
    Booking.countDocuments({ astrologer: v._id, status: 'accepted' }),
    Payout.aggregate([{ $match: { vendorId: v._id } }, { $group: { _id: '$status', earned: { $sum: '$earned' }, commission: { $sum: '$commission' }, payable: { $sum: '$payable' } } }]),
    Product.countDocuments({ vendorId: v._id }),
    Order.countDocuments({ vendorId: v._id, status: { $in: ['placed', 'confirmed'] } }),
  ]);
  const by = Object.fromEntries(payouts.map((x) => [x._id, x]));
  sendResponse(res, 200, 'OK', {
    status: v.status, accountType: v.accountType || 'astrologer', isOnline: v.isOnline, rating: v.rating, ratingCount: await Booking.countDocuments({ astrologer: v._id, rating: { $ne: null } }), totalConsultations: v.totalConsultations,
    pendingRequests: pending, upcoming, products, ordersToProcess,
    earnings: {
      totalEarned: (by.pending?.earned || 0) + (by.settled?.earned || 0),
      commission: (by.pending?.commission || 0) + (by.settled?.commission || 0),
      pendingPayable: by.pending?.payable || 0,
      settled: by.settled?.payable || 0,
    },
  });
});

// ---------- reviews ----------
/** What users rated this astrologer: the average, how many of each star, and the latest comments. */
export const reviews = asyncHandler(async (req, res) => {
  const { p, limit, skip } = paged(req);
  const q = { astrologer: req.user.sub, rating: { $ne: null } };
  const [items, total, stars] = await Promise.all([
    Booking.find(q).select('rating review mode updatedAt customer').populate('customer', 'name').sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    Booking.countDocuments(q),
    Booking.aggregate([{ $match: q }, { $group: { _id: '$rating', n: { $sum: 1 } } }]),
  ]);
  const counts = [1, 2, 3, 4, 5].map((n) => stars.find((s) => s._id === n)?.n || 0);
  const average = total ? counts.reduce((a, c, i) => a + c * (i + 1), 0) / total : 0;
  sendResponse(res, 200, 'OK', { ...shape(items, total, p, limit), average: Math.round(average * 10) / 10, counts });
});

// ---------- consultations ----------
export const listBookings = asyncHandler(async (req, res) => {
  const { p, limit, skip } = paged(req);
  const q = { astrologer: req.user.sub };
  if (str(req.query.status)) q.status = str(req.query.status);
  const [items, total] = await Promise.all([Booking.find(q).populate('customer', 'name phone city dob birthTime birthPlace').sort({ scheduledAt: -1 }).skip(skip).limit(limit).lean(), Booking.countDocuments(q)]);
  // the number is shared only once the astrologer has accepted (and stays for completed sessions)
  for (const b of items) if (b.customer && !['accepted', 'completed'].includes(b.status)) delete b.customer.phone;
  sendResponse(res, 200, 'OK', shape(items, total, p, limit));
});

/** Full details of the person who booked this astrologer. The phone number is only included once the booking is accepted. */
export const bookingCustomer = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Booking not found');
  const b = await Booking.findOne({ _id: req.params.id, astrologer: req.user.sub })
    .populate('customer', 'name phone gender dob birthTime birthPlace city language interests familyMembers imageUrl').lean();
  if (!b || !b.customer) throw new ApiError(404, 'Booking not found');
  const c = b.customer;
  if (!['accepted', 'completed'].includes(b.status)) delete c.phone;
  c.premium = Boolean((await perksFor('user', c._id)).member_badge);
  sendResponse(res, 200, 'OK', { customer: c, booking: { _id: b._id, code: b.bookingId, mode: b.mode, status: b.status, minutes: b.durationMinutes, scheduledAt: b.scheduledAt } });
});

/** The kundli of the person who booked this astrologer, worked out from the birth details on their profile (shown inside the chat). */
export const bookingKundli = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Booking not found');
  const b = await Booking.findOne({ _id: req.params.id, astrologer: req.user.sub, status: { $in: ['accepted', 'completed'] } }).populate('customer', 'name dob birthTime birthPlace city').lean();
  if (!b?.customer) throw new ApiError(404, 'Booking not found');
  const c = b.customer;
  const dob = String(c.dob || '').slice(0, 10);
  const time = String(c.birthTime || '').slice(0, 5);
  const placeText = c.birthPlace || c.city || '';
  const missing = [!/^\d{4}-\d{2}-\d{2}$/.test(dob) && 'date of birth', !time && 'time of birth', !placeText && 'place of birth'].filter(Boolean);
  const k = /^\d{4}-\d{2}-\d{2}$/.test(dob) ? buildKundli({ dob, time, place: await resolvePlace(placeText) }) : null;
  if (!k) return sendResponse(res, 200, 'OK', { complete: false, name: c.name, missing: missing.length ? missing : ['a valid date of birth'] });
  sendResponse(res, 200, 'OK', { complete: true, missing, name: c.name, person: { name: c.name, dob, time, place: placeText }, ...k, reading: plainReading(k) });
});

export const acceptBooking = asyncHandler(async (req, res) => {
  await approvedMe(req);
  const pending = await Booking.findOne({ _id: req.params.id, astrologer: req.user.sub, status: 'pending' }).select('scheduledAt durationMinutes');
  if (!pending) throw new ApiError(409, 'Only pending requests can be accepted');
  // the paid time starts now (or at the booked time, for a later slot)
  const startedAt = new Date(Math.max(Date.now(), new Date(pending.scheduledAt).getTime()));
  const b = await Booking.findOneAndUpdate({ _id: pending._id, status: 'pending' }, { $set: { status: 'accepted', phase: 'live', startedAt, expiresAt: new Date(startedAt.getTime() + pending.durationMinutes * 60_000) } }, { new: true });
  if (!b) throw new ApiError(409, 'Only pending requests can be accepted');
  await notify({ role: 'ADMIN', type: 'booking', title: 'Booking accepted', body: `${b.bookingId} was accepted by the astrologer`, link: '/admin/astrology/consultations' });
  await postBirthDetails(b); // chat: the user's name, date, time and place of birth arrive as the first message
  // audio / video booked for now: the call starts as soon as the astrologer accepts (the user's phone rings)
  let callId = null;
  if (['audio', 'video'].includes(b.mode) && isInstant(b)) {
    try { callId = (await startCall(req.user, String(b._id))).session._id; } catch (e) { console.error('auto call failed:', e.message); }
  }
  await notify({ role: 'USER', id: b.customer, type: 'booking', title: 'Booking accepted', body: b.mode === 'chat' ? `${b.bookingId} is confirmed. Tap to open the chat.` : `${b.bookingId} is confirmed. You can start the session at the scheduled time.`, hi: { title: 'बुकिंग स्वीकार हुई', body: b.mode === 'chat' ? `${b.bookingId} पक्की हो गई है। चैट खोलने के लिए टैप करें।` : `${b.bookingId} पक्की हो गई है। तय समय पर आप सेशन शुरू कर सकते हैं।` }, link: b.mode === 'chat' ? `/user/chat/${b._id}` : '/user/astrology/sessions' });
  // the user's waiting screen opens the chat (or waits for the ring) the moment this arrives
  announceBusy(req.user.sub);
  emitTo('USER', b.customer, 'booking:accepted', { bookingId: b._id, mode: b.mode, instant: isInstant(b), link: b.mode === 'chat' ? `/user/chat/${b._id}` : '/user/astrology/sessions', callId });
  sendResponse(res, 200, 'Booking accepted', { ...b.toObject(), callId });
});

export const rejectBooking = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Booking rejected, user refunded', await cancelBooking(req.params.id, { astrologer: req.user.sub }, ['pending'])));

export const finishBooking = asyncHandler(async (req, res) => sendResponse(res, 200, 'Consultation completed', await completeBooking(req.params.id, await approvedMe(req))));

// ---------- earnings ----------
export const earnings = asyncHandler(async (req, res) => {
  const items = await Payout.find({ vendorId: req.user.sub }).sort({ createdAt: -1 }).limit(50).lean();
  const min = (await Setting.findOne({ key: 'astrology.commission' }).lean())?.value?.minWithdrawal ?? 500;
  sendResponse(res, 200, 'OK', { payouts: items, minWithdrawal: min });
});

export const requestWithdrawal = asyncHandler(async (req, res) => {
  const min = (await Setting.findOne({ key: 'astrology.commission' }).lean())?.value?.minWithdrawal ?? 500;
  const payouts = await Payout.find({ vendorId: req.user.sub, status: 'pending', withdrawalRequested: false, payable: { $gte: min } });
  if (!payouts.length) throw new ApiError(409, `You need at least ₹${min} of unpaid earnings to request a withdrawal`);
  await Payout.updateMany({ _id: { $in: payouts.map((p) => p._id) } }, { $set: { withdrawalRequested: true } });
  const vendor = await Astrologer.findById(req.user.sub).select('name');
  await notify({ role: 'ADMIN', type: 'payout', title: 'Withdrawal requested', body: `${vendor?.name} requested a payout`, link: '/admin/astrology/payouts' });
  sendResponse(res, 200, 'Withdrawal requested. The admin will settle it soon.', { requested: payouts.length });
});

// ---------- products ----------
const PRODUCT_FIELDS = ['name', 'sku', 'imageUrl', 'description'];
const productPayload = async (b) => {
  const out = {};
  for (const k of PRODUCT_FIELDS) if (typeof b[k] === 'string') out[k] = b[k].trim().slice(0, 1000);
  for (const k of ['price', 'mrp', 'stock']) if (b[k] !== undefined && b[k] !== '') {
    const n = Number(b[k]);
    if (!(n >= 0)) throw new ApiError(400, `${k} must be a positive number`);
    out[k] = n;
  }
  if (typeof b.active === 'boolean') out.active = b.active;
  const variants = cleanVariants(b.variants);
  if (variants) { out.variants = variants; if (variants.length) out.stock = variantStock(variants); }
  if (b.category !== undefined) {
    if (!mongoose.isValidObjectId(b.category) || !(await ProductCategory.exists({ _id: b.category }))) throw new ApiError(400, 'Choose a valid category');
    out.category = b.category;
  }
  return out;
};

export const listProducts = asyncHandler(async (req, res) => {
  const { p, limit, skip } = paged(req);
  const q = { vendorId: req.user.sub };
  const [items, total] = await Promise.all([Product.find(q).populate('category', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Product.countDocuments(q)]);
  sendResponse(res, 200, 'OK', shape(items, total, p, limit));
});

// One account lists a product name only once (capitals and extra spaces do not make it a different name).
const sameName = (vendorId, name, exceptId) => {
  const words = String(name).trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return Product.findOne({ vendorId, name: new RegExp(`^\\s*${words.join('\\s+')}\\s*$`, 'i'), ...(exceptId ? { _id: { $ne: exceptId } } : {}) });
};
const DUPLICATE = 'You already have a product with this name. Edit that one, or use a different name.';
const adding = new Set(); // so two saves arriving together cannot both get past the check

export const createProduct = asyncHandler(async (req, res) => {
  const v = await vendorAccount(req);
  const data = await productPayload(req.body || {});
  if (!data.name || data.price === undefined || !data.category) throw new ApiError(400, 'Name, price and category are required');
  const key = String(v._id);
  if (adding.has(key)) throw new ApiError(429, 'Your product is still being saved');
  adding.add(key);
  let created;
  try {
    const same = await sameName(v._id, data.name);
    if (same) {
      // the very same form saved again just after (the first answer was lost): it is already done
      const repeat = same.price === data.price && same.imageUrl === (data.imageUrl || '') && Date.now() - same.createdAt < 2 * 60_000;
      if (repeat) return sendResponse(res, 200, 'This product is already added', same);
      throw new ApiError(409, DUPLICATE);
    }
    created = await Product.create({ ...data, vendorId: v._id, vendorName: v.name, sellerType: v.accountType === 'vendor' ? 'vendor' : 'astrologer', approval: 'pending' });
  } finally {
    adding.delete(key);
  }
  await notify({ role: 'ADMIN', type: 'product', title: 'Product awaiting approval', body: `${v.name}: ${created.name}`, link: '/admin/ecommerce/vendor-products' });
  sendResponse(res, 201, 'Product submitted for admin approval', created);
});

export const updateProduct = asyncHandler(async (req, res) => {
  await vendorAccount(req);
  const data = await productPayload(req.body || {});
  // Changing what is being sold sends the listing back for review; stock / visibility changes do not.
  const needsReview = ['name', 'price', 'mrp', 'category', 'description', 'imageUrl'].some((k) => k in data);
  if (data.name) {
    const current = await Product.findOne({ _id: req.params.id, vendorId: req.user.sub }).select('name');
    // only a rename is checked, so older duplicates can still be edited
    if (current && current.name.toLowerCase() !== data.name.toLowerCase() && (await sameName(req.user.sub, data.name, current._id))) throw new ApiError(409, DUPLICATE);
  }
  const p = await Product.findOneAndUpdate({ _id: req.params.id, vendorId: req.user.sub }, { $set: { ...data, ...(needsReview ? { approval: 'pending' } : {}) } }, { new: true, runValidators: true });
  if (!p) throw new ApiError(404, 'Product not found');
  sendResponse(res, 200, needsReview ? 'Saved. Changes need admin approval.' : 'Saved', p);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  await vendorAccount(req);
  const p = await Product.findOneAndDelete({ _id: req.params.id, vendorId: req.user.sub });
  if (!p) throw new ApiError(404, 'Product not found');
  sendResponse(res, 200, 'Deleted', { id: req.params.id });
});

export const categories = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await ProductCategory.find({ active: true }).sort({ name: 1 }).lean()));

// ---------- orders ----------
export const listOrders = asyncHandler(async (req, res) => {
  const { p, limit, skip } = paged(req);
  const q = { vendorId: req.user.sub };
  if (str(req.query.status)) q.status = str(req.query.status);
  const [items, total] = await Promise.all([Order.find(q).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Order.countDocuments(q)]);
  sendResponse(res, 200, 'OK', shape(items, total, p, limit));
});

export const updateOrder = asyncHandler(async (req, res) => {
  await vendorAccount(req);
  const status = req.body?.status;
  if (!['confirmed', 'shipped', 'delivered'].includes(status)) throw new ApiError(400, 'Vendors can confirm, ship or deliver orders');
  const order = await Order.findOne({ _id: req.params.id, vendorId: req.user.sub });
  if (!order) throw new ApiError(404, 'Order not found');
  sendResponse(res, 200, 'Order updated', await applyOrderStatus(order, { status, courier: req.body.courier, awb: req.body.awb }));
});

// ---------- subscription (astrologers) ----------
const astrologerOnly = async (req) => {
  const v = await approvedMe(req);
  if (v.accountType === 'vendor') throw new ApiError(403, 'Subscriptions are for astrologer accounts');
  return v;
};

export const subscriptionPlans = asyncHandler(async (req, res) => {
  const [plans, mine, perks] = await Promise.all([activePlans('astrologer'), mySubscriptions({ astrologer: req.user.sub }), perksFor('astrologer', req.user.sub)]);
  const now = new Date();
  const limit = perks.client_broadcast || 0;
  const broadcast = limit ? { limit, used: await sentToday(req.user.sub) } : null;
  sendResponse(res, 200, 'OK', { plans, mine, current: mine.find((s) => s.status === 'active' && s.startsAt <= now) || null, broadcast });
});

export const requestSubscription = asyncHandler(async (req, res) => {
  const v = await astrologerOnly(req);
  if (!mongoose.isValidObjectId(req.body?.planId)) throw new ApiError(400, 'Choose a plan');
  const plan = await SubscriptionPlan.findOne({ _id: req.body.planId, active: true, audience: 'astrologer' }).populate({ path: 'features', match: { active: true }, select: 'name price sortOrder key value' }).lean();
  if (!plan) throw new ApiError(404, 'This plan is no longer available');
  if (await Subscription.exists({ astrologer: v._id, plan: plan._id, status: 'requested' })) throw new ApiError(409, 'You already requested this plan. The admin will activate it soon.');
  const created = await Subscription.create({ ...snapshotOf(plan), astrologer: v._id, astrologerName: v.name });
  await notify({ role: 'ADMIN', type: 'subscription', title: 'Subscription requested', body: `${v.name}: ${plan.name} (₹${plan.price})`, link: '/admin/astrology/subscriptions?tab=subscribers' });
  sendResponse(res, 201, 'Requested. The admin will activate your plan once the payment is received.', created);
});

// ---------- broadcast to own clients (a plan perk) ----------
const sentToday = (astrologer) => PushNotification.countDocuments({ astrologer, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
const sending = new Set(); // one send at a time per astrologer, so two quick taps cannot pass the daily limit

export const broadcastToClients = asyncHandler(async (req, res) => {
  const v = await astrologerOnly(req);
  const limit = (await perksFor('astrologer', v._id)).client_broadcast || 0;
  if (!limit) throw new ApiError(403, 'Your plan does not include broadcast messages');
  const title = str(req.body?.title).trim().slice(0, 80);
  const body = str(req.body?.body).trim().slice(0, 500);
  if (!title || !body) throw new ApiError(400, 'Write a title and a message');
  const key = String(v._id);
  if (sending.has(key)) throw new ApiError(429, 'Your last message is still being sent');
  sending.add(key);
  try {
    if ((await sentToday(v._id)) >= limit) throw new ApiError(429, `Your plan allows ${limit} broadcast(s) a day. Please try again tomorrow.`);
    const to = await AUDIENCE_RESOLVERS.my_clients({ astrologer: v._id });
    if (!to.length) throw new ApiError(409, 'You have no past clients yet');
    const message = { title: `${v.name}: ${title}`, body, link: `/user/astrology/astrologers/${v._id}`, theme: 'royal', ctaLabel: 'View profile' };
    const recipients = await deliver(to, message);
    await PushNotification.create({ ...message, audience: 'my_clients', astrologer: v._id, sentBy: v.name, recipients, status: 'sent' });
    sendResponse(res, 201, `Sent to ${recipients} client(s)`, { recipients });
  } finally {
    sending.delete(key);
  }
});
