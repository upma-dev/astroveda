import { makeCrud } from '../../../../utils/crud.js';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { sendResponse } from '../../../../utils/response.js';
import { Customer } from '../models/customer.model.js';
import { Astrologer } from '../models/astrologer.model.js';
import { AstroCategory } from '../models/astroCategory.model.js';
import { Booking } from '../models/booking.model.js';
import { Dispute } from '../models/dispute.model.js';
import { Complaint } from '../models/complaint.model.js';
import { AstroService, Horoscope, AstroReport } from '../models/astroContent.model.js';
import { AiGuide, seedGuides } from '../../../user/aiGuides.js';
import { Transaction, Payout } from '../models/finance.model.js';
import { Product } from '../../../ecommerce/admin/models/catalog.model.js';
import { Order } from '../../../ecommerce/admin/models/order.model.js';
import { erasePartner } from '../../../vendor/controllers/vendor.controller.js';
import { Banner, PushNotification } from '../models/marketing.model.js';
import mongoose from 'mongoose';
import { AUDIENCE_RESOLVERS, THEMES, deliver, withName } from '../../../../core/notifications/broadcast.service.js';
import { notify } from '../../../../core/notifications/notify.js';
import { inHindi } from '../../../../core/notifications/hindi.js';
import { CallSession } from '../../../calls/callSession.model.js';
import { cancelBooking } from '../../services/booking.service.js';
import { finishSession } from '../../services/session.service.js';
import { getPricing } from '../../../../core/pricing/pricing.service.js';
import { fill } from '../../../../core/mail/templates.js';

const refCustomer = { path: 'customer', select: 'name phone' };

export const customers = makeCrud(Customer, { search: ['name', 'phone', 'city'], filters: ['status'] });
export const astrologers = makeCrud(Astrologer, { search: ['name', 'phone', 'category', 'languages'], filters: ['status', 'category', 'accountType'] });
/** The admin removes a vendor, with the same checks as when the vendor does it. Astrologers are managed on their own page. */
export const removeSeller = asyncHandler(async (req, res) => {
  const v = mongoose.isValidObjectId(req.params.id) && await Astrologer.findOne({ _id: req.params.id, accountType: 'vendor', status: { $ne: 'deleted' } });
  if (!v) throw new ApiError(404, 'Vendor not found');
  await erasePartner(v);
  sendResponse(res, 200, 'Vendor deleted', { id: req.params.id });
});
/** Everyone who sells products: vendors, plus astrologers who have listed at least one. With their products, rating, earnings and orders. */
export const sellers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const listed = (await Product.distinct('vendorId')).filter(Boolean);
  const and = [{ $or: [{ accountType: 'vendor' }, { _id: { $in: listed } }] }, { status: { $ne: 'deleted' } }];
  if (typeof req.query.status === 'string' && req.query.status) and.push({ status: req.query.status });
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    and.push({ $or: [{ name: rx }, { phone: rx }, { city: rx }] });
  }
  const q = { $and: and };
  const [items, total] = await Promise.all([Astrologer.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Astrologer.countDocuments(q)]);
  const match = { $match: { vendorId: { $in: items.map((i) => i._id) } } };
  const [counts, money, orders] = await Promise.all([
    Product.aggregate([match, { $group: {
      _id: '$vendorId',
      total: { $sum: 1 },
      pending: { $sum: { $cond: [{ $eq: ['$approval', 'pending'] }, 1, 0] } },
      reviews: { $sum: '$reviewCount' },
      stars: { $sum: { $multiply: ['$rating', '$reviewCount'] } },
    } }]),
    Payout.aggregate([match, { $group: { _id: { vendor: '$vendorId', status: '$status' }, earned: { $sum: '$earned' }, commission: { $sum: '$commission' }, payable: { $sum: '$payable' } } }]),
    Order.aggregate([match, { $group: { _id: '$vendorId', total: { $sum: 1 }, open: { $sum: { $cond: [{ $in: ['$status', ['placed', 'confirmed', 'shipped', 'return_requested']] }, 1, 0] } } } }]),
  ]);
  const by = new Map(counts.map((c) => [String(c._id), c]));
  const ordersBy = new Map(orders.map((o) => [String(o._id), o]));
  for (const i of items) {
    const id = String(i._id);
    const p = by.get(id);
    const mine = money.filter((m) => String(m._id.vendor) === id);
    const sum = (field, status) => mine.filter((m) => !status || m._id.status === status).reduce((n, m) => n + m[field], 0);
    Object.assign(i, {
      productCount: p?.total || 0,
      pendingCount: p?.pending || 0,
      reviewCount: p?.reviews || 0,
      productRating: p?.reviews ? Math.round((p.stars / p.reviews) * 10) / 10 : 0,
      earned: sum('earned'),
      commission: sum('commission'),
      unpaid: sum('payable', 'pending'),
      paid: sum('payable', 'settled'),
      orderCount: ordersBy.get(id)?.total || 0,
      openOrders: ordersBy.get(id)?.open || 0,
    });
  }
  sendResponse(res, 200, 'OK', { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// A status change made by the admin reaches the partner at once (notification + their open app refreshes).
const STATUS_NOTE = {
  approved: ['Profile approved', 'Your profile is live. You can start now.', 'प्रोफ़ाइल स्वीकृत', 'आपकी प्रोफ़ाइल लाइव है। अब आप शुरू कर सकते हैं।'],
  rejected: ['Profile not approved', 'Your profile was not approved. Please contact support.', 'प्रोफ़ाइल स्वीकृत नहीं हुई', 'आपकी प्रोफ़ाइल स्वीकृत नहीं हुई। कृपया सपोर्ट से संपर्क करें।'],
  suspended: ['Account suspended', 'Your account has been suspended. Please contact support.', 'खाता निलंबित', 'आपका खाता निलंबित कर दिया गया है। कृपया सपोर्ट से संपर्क करें।'],
};
const updatePartner = astrologers.update;
astrologers.update = asyncHandler(async (req, res, next) => {
  const before = await Astrologer.findById(req.params.id).select('status').lean();
  await updatePartner(req, res, next);
  const after = await Astrologer.findById(req.params.id).select('status').lean();
  if (before && after && before.status !== after.status && STATUS_NOTE[after.status]) {
    const [title, body, titleHi, bodyHi] = STATUS_NOTE[after.status];
    await notify({ role: 'VENDOR', id: req.params.id, type: 'account', title, body, hi: { title: titleHi, body: bodyHi }, link: '' });
  }
});
// Category -> Service -> Astrologer -> charge. The links are by name, so a rename or delete is carried through here.
export const categories = makeCrud(AstroCategory, {
  search: ['name'], filters: ['active'], sort: { name: 1 },
  decorate: (items) => Promise.all(items.map(async (c) => {
    c.access ||= 'all'; // made before this choice existed
    [c.serviceCount, c.astrologerCount] = await Promise.all([AstroService.countDocuments({ category: c.name }), Astrologer.countDocuments({ category: c.name, accountType: { $ne: 'vendor' } })]);
  })),
});
const updateCategory = categories.update;
categories.update = asyncHandler(async (req, res, next) => {
  const before = await AstroCategory.findById(req.params.id).select('name').lean();
  await updateCategory(req, res, next);
  const after = await AstroCategory.findById(req.params.id).select('name').lean();
  if (before && after && before.name !== after.name) {
    await Promise.all([AstroService.updateMany({ category: before.name }, { category: after.name }), Astrologer.updateMany({ category: before.name }, { category: after.name })]);
  }
});
const removeCategory = categories.remove;
categories.remove = asyncHandler(async (req, res, next) => {
  const c = await AstroCategory.findById(req.params.id).select('name').lean();
  if (c && ((await AstroService.exists({ category: c.name })) || (await Astrologer.exists({ category: c.name })))) {
    throw new ApiError(409, 'Services or astrologers still use this category. Move them first, or switch the category off.');
  }
  await removeCategory(req, res, next);
});
export const bookings = makeCrud(Booking, {
  search: ['bookingId'],
  filters: ['status', 'mode'],
  populate: [refCustomer, { path: 'astrologer', select: 'name' }],
  sort: { scheduledAt: -1 },
});
const updateBooking = bookings.update;
bookings.update = asyncHandler(async (req, res, next) => {
  if (req.body && 'status' in req.body) throw new ApiError(400, 'Use the Complete / Cancel actions so money and earnings stay correct');
  return updateBooking(req, res, next);
});
export const calls = makeCrud(CallSession, {
  filters: ['status', 'mode', 'provider'],
  populate: [{ path: 'booking', select: 'bookingId' }],
});
export const disputes = makeCrud(Dispute, {
  filters: ['status'],
  populate: [refCustomer, { path: 'booking', select: 'bookingId' }],
});
export const complaints = makeCrud(Complaint, { search: ['subject'], filters: ['status'], populate: [refCustomer] });
export const services = makeCrud(AstroService, {
  search: ['name'], filters: ['type', 'active'],
  decorate: (items) => Promise.all(items.map(async (s) => { s.astrologerCount = await Astrologer.countDocuments({ servicesOffered: s.name }); })),
});
const updateService = services.update;
services.update = asyncHandler(async (req, res, next) => {
  const before = await AstroService.findById(req.params.id).select('name').lean();
  await updateService(req, res, next);
  const after = await AstroService.findById(req.params.id).select('name').lean();
  if (before && after && before.name !== after.name) {
    await Astrologer.updateMany({ servicesOffered: before.name }, { $set: { 'servicesOffered.$': after.name } });
    await Astrologer.updateMany({ 'servicePrices.name': before.name }, { $set: { 'servicePrices.$.name': after.name } });
  }
});
const removeService = services.remove;
services.remove = asyncHandler(async (req, res, next) => {
  const s = await AstroService.findById(req.params.id).select('name').lean();
  await removeService(req, res, next);
  if (s && !(await AstroService.exists({ name: s.name }))) await Astrologer.updateMany({ servicesOffered: s.name }, { $pull: { servicesOffered: s.name, servicePrices: { name: s.name } } });
});
export const horoscopes = makeCrud(Horoscope, { search: ['sign', 'content'], filters: ['period', 'sign'], sort: { publishDate: -1, sign: 1 } });
// a rewritten text needs new English and Hindi versions (made within minutes by horoscope.service)
const updateHoroscope = horoscopes.update;
horoscopes.update = asyncHandler((req, res, next) => { if (req.body?.content !== undefined) req.body = { ...req.body, contentEn: '', contentHi: '' }; return updateHoroscope(req, res, next); });
export const aiGuides = makeCrud(AiGuide, { search: ['name', 'topic'], sort: { sortOrder: 1, createdAt: 1 } });
const listGuides = aiGuides.list;
aiGuides.list = asyncHandler(async (req, res, next) => { await seedGuides(); await listGuides(req, res, next); });
export const reports = makeCrud(AstroReport, { search: ['name'], filters: ['active'] });
export const transactions = makeCrud(Transaction, { search: ['txnId', 'customerName', 'reference'], filters: ['status', 'type', 'module', 'method'] });
export const payouts = makeCrud(Payout, { search: ['vendorName'], filters: ['status', 'module'] });
export const banners = makeCrud(Banner, { search: ['title'], filters: ['placement', 'active'], sort: { sortOrder: 1, createdAt: -1 } });
export const pushNotifications = makeCrud(PushNotification, { search: ['title'], filters: ['status'] });

export const completeBookingAdmin = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Session ended and billed', await finishSession({ bookingId: req.params.id, endedBy: 'admin', reason: 'Ended by admin' })));

export const cancelBookingAdmin = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Booking cancelled and refunded', await cancelBooking(req.params.id, {}, ['pending', 'accepted'], 'Cancelled by admin')));

/** Admin writes a message to the user of a booking: shown in the app only. (The admin does not write e-mails: those use the templates in Messages & Bills.) */
export const messageBookingUser = asyncHandler(async (req, res) => {
  const text = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!text) throw new ApiError(400, 'Write a message first');
  if (text.length > 2000) throw new ApiError(400, 'Message is too long (max 2000 characters)');
  const b = await Booking.findById(req.params.id).populate('customer', 'name email').populate('astrologer', 'name');
  if (!b?.customer) throw new ApiError(404, 'Booking not found');
  const pricing = await getPricing();
  const vars = { name: b.customer.name, astrologer: b.astrologer?.name || '', code: b.bookingId, amount: `₹${b.amount}` };
  const message = fill(text, vars);
  const hi = async () => { const words = await inHindi([text]); return words && { title: `${pricing.business.name} का संदेश`, body: fill(words[0], vars).slice(0, 300) }; };
  const title = `Message from ${pricing.business.name}`;
  await notify({ role: 'USER', id: b.customer._id, type: 'message', title, body: message.slice(0, 300), hi, link: '/user/astrology/sessions' });
  sendResponse(res, 200, 'Message sent in the app');
});

/** Admin refunds a dispute (credits the customer wallet and logs a refund transaction) or rejects it. */
export const resolveDispute = asyncHandler(async (req, res) => {
  const { action, adminNote = '' } = req.body || {};
  if (!['refund', 'reject'].includes(action)) throw new ApiError(400, "action must be 'refund' or 'reject'");

  // Atomic open -> final transition so two clicks can't refund twice.
  const dispute = await Dispute.findOneAndUpdate(
    { _id: req.params.id, status: 'open' },
    { $set: { status: action === 'refund' ? 'refunded' : 'rejected', adminNote: String(adminNote) } },
    { new: true }
  ).populate('customer', 'name');
  if (!dispute) throw new ApiError(409, 'Dispute not found or already resolved');

  if (action === 'refund' && dispute.amount > 0) {
    await Customer.updateOne({ _id: dispute.customer._id }, { $inc: { walletBalance: dispute.amount } });
    await Transaction.create({
      module: 'astrology',
      customer: dispute.customer._id,
      customerName: dispute.customer.name,
      type: 'refund',
      method: 'wallet',
      amount: dispute.amount,
      status: 'refunded',
      reference: `Dispute ${dispute._id}`,
    });
  }
  // the user hears about it only once the money is really in the wallet (or the request was closed)
  await notify({ role: 'USER', id: dispute.customer._id, type: action === 'refund' ? 'refund' : 'dispute', title: action === 'refund' ? 'Refund issued' : 'Refund request closed', body: action === 'refund' ? `₹${dispute.amount} was added to your wallet.` : `Your refund request was reviewed and closed.${dispute.adminNote ? ` ${dispute.adminNote}` : ''}`, hi: action === 'refund' ? { title: 'रिफ़ंड हो गया', body: `₹${dispute.amount} आपके वॉलेट में जोड़ दिए गए हैं।` } : { title: 'रिफ़ंड अनुरोध बंद किया गया', body: `आपके रिफ़ंड अनुरोध की जाँच करके उसे बंद कर दिया गया है।${dispute.adminNote ? ` ${dispute.adminNote}` : ''}` }, link: action === 'refund' ? '/user/wallet' : '/user/astrology/sessions' });
  sendResponse(res, 200, 'Dispute updated', dispute);
});

export const settlePayout = asyncHandler(async (req, res) => {
  const payout = await Payout.findOneAndUpdate(
    { _id: req.params.id, status: 'pending', payable: { $gt: 0 } },
    { $set: { status: 'settled', settledAt: new Date() } },
    { new: true }
  );
  if (!payout) throw new ApiError(409, 'Payout not found, already settled, or nothing to pay');
  if (payout.vendorId) await notify({ role: 'VENDOR', id: payout.vendorId, type: 'payout', title: 'Payout settled', body: `₹${payout.payable} has been paid to you`, hi: { title: 'भुगतान हो गया', body: `आपको ₹${payout.payable} का भुगतान कर दिया गया है` }, link: '/vendor/earnings' });
  if (payout.deliveryPartner) await notify({ role: 'DELIVERY', id: payout.deliveryPartner, type: 'payout', title: 'Withdrawal paid', body: `₹${payout.payable} has been paid to you`, link: '/delivery' });
  sendResponse(res, 200, 'Payout settled', payout);
});

/** Sends a broadcast to the chosen people's in-app notifications. Phone push (FCM) still needs a Firebase service account. */
export const sendPush = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const text = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const title = text(b.title, 120);
  const written = text(b.body, 1000);
  if (!title || !written) throw new ApiError(400, 'title and body are required');
  const { body } = withName({ title, body: written }, b.greet === true);
  if (!Object.hasOwn(AUDIENCE_RESOLVERS, b.audience) || b.audience === 'my_clients') throw new ApiError(400, 'Choose who should get this');
  const plan = b.audience === 'plan_subscribers' && mongoose.isValidObjectId(b.plan) ? b.plan : null;
  const design = { theme: THEMES.includes(b.theme) ? b.theme : '', imageUrl: text(b.imageUrl, 500), ctaLabel: text(b.ctaLabel, 30), link: text(b.link, 300) };
  if (design.link && !/^(\/(?!\/)|https:\/\/)/.test(design.link)) throw new ApiError(400, 'The link must start with / or https://');
  const to = await AUDIENCE_RESOLVERS[b.audience]({ plan });
  if (!to.length) throw new ApiError(409, 'Nobody is in this audience yet, so nothing was sent');
  const recipients = await deliver(to, { title, body, ...design });
  const doc = await PushNotification.create({ title, body, audience: b.audience, plan, ...design, recipients, status: 'sent' });
  sendResponse(res, 201, `Sent to ${recipients}`, doc);
});

export const dashboard = asyncHandler(async (_req, res) => {
  const now = new Date();
  const monthsBack = 6;
  const from = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1), 1);

  const [users, astrologersActive, consultations, pendingAstrologers, pendingBookings, openComplaints, openDisputes, revenueAgg, monthly, recent] =
    await Promise.all([
      Customer.countDocuments(),
      Astrologer.countDocuments({ status: 'approved' }),
      Booking.countDocuments(),
      Astrologer.find({ status: 'pending' }).select('name category').limit(5).lean(),
      Booking.find({ status: 'pending' }).populate('customer', 'name').sort({ scheduledAt: 1 }).limit(5).lean(),
      Complaint.countDocuments({ status: 'open' }),
      Dispute.countDocuments({ status: 'open' }),
      Transaction.aggregate([
        { $match: { module: 'astrology', status: 'success', type: { $ne: 'wallet_topup' } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { module: 'astrology', status: 'success', type: { $ne: 'wallet_topup' }, createdAt: { $gte: from } } },
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, total: { $sum: '$amount' } } },
      ]),
      Booking.find().populate('customer', 'name').populate('astrologer', 'name').sort({ createdAt: -1 }).limit(6).lean(),
    ]);

  const byKey = new Map(monthly.map((r) => [`${r._id.y}-${r._id.m}`, r.total]));
  const revenueByMonth = Array.from({ length: monthsBack }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthsBack - 1 - i), 1);
    return { label: d.toLocaleString('en', { month: 'short' }), value: byKey.get(`${d.getFullYear()}-${d.getMonth() + 1}`) || 0 };
  });

  sendResponse(res, 200, 'OK', {
    totals: { users, astrologers: astrologersActive, consultations, revenue: revenueAgg[0]?.total || 0, openComplaints, openDisputes },
    revenueByMonth,
    pendingAstrologers,
    pendingBookings,
    recentBookings: recent,
  });
});
