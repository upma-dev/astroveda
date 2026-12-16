// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import express from 'express';
// import rateLimit from 'express-rate-limit';
// import mongoose from 'mongoose';
// import { asyncHandler } from '../../utils/asyncHandler.js';
// import { ApiError } from '../../utils/ApiError.js';
// import { sendResponse } from '../../utils/response.js';
// import { makeCrud, mountCrud } from '../../utils/crud.js';
// import { config } from '../../config/env.js';
// import { signToken } from '../../core/auth/auth.middleware.js';
// import { Order } from '../ecommerce/admin/models/order.model.js';
// import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
// import { Payout } from '../astrology/admin/models/finance.model.js';
// import { applyOrderStatus } from '../ecommerce/services/order.service.js';
// import { getPricing } from '../../core/pricing/pricing.service.js';
// import { startSignup, riderRegistrationAuth, uploadDocument, finishSignup, riderKyc, riderDocument, rejectRider, sendRiderDocument } from './delivery.register.js';
// import { notify } from '../../core/notifications/notify.js';
// import { Zone, DeliveryPartner, CourierPartner } from './delivery.models.js';
// import { assignDelivery, newDeliveryCode, pointOf, ordersFor } from './delivery.service.js';
// import { selfieLimiter, selfiePhoto, storeSelfie, useRiderSelfie } from '../selfie/selfie.js';

// const phoneOf = (v) => String(v || '').replace(/\D/g, '').slice(-10);

// // ---------- login: only numbers the admin has added ----------
// const findPartner = async (body) => {
//   if (!config.useDefaultOtp) throw new ApiError(501, 'SMS OTP is not connected yet');
//   const phone = phoneOf(body?.phone);
//   const partner = phone.length === 10 && (await DeliveryPartner.findOne({ phone }));
//   if (!partner) throw new ApiError(404, 'No delivery account with this number. Use "Create account".');
//   if (partner.pending) throw new ApiError(403, 'Your account is waiting for admin approval');
//   if (!partner.active) throw new ApiError(403, 'This account is switched off. Contact the admin.');
//   return partner;
// };
// export const deliveryAuth = express.Router();
// deliveryAuth.use(rateLimit({ windowMs: 10 * 60_000, max: 80, standardHeaders: true, legacyHeaders: false }));
// // ---------- create account (details and documents), then the admin approves ----------
// deliveryAuth.get('/zones', asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await Zone.find({ active: true }).select('name').sort({ name: 1 }).lean())));
// deliveryAuth.post('/signup', startSignup);
// deliveryAuth.post('/register/upload', riderRegistrationAuth, uploadDocument);
// deliveryAuth.post('/register', riderRegistrationAuth, finishSignup);

// deliveryAuth.post('/otp', asyncHandler(async (req, res) => {
//   await findPartner(req.body);
//   sendResponse(res, 200, 'OTP sent', { hint: `Test mode: use OTP ${config.defaultOtp}` });
// }));
// deliveryAuth.post('/verify', asyncHandler(async (req, res) => {
//   const partner = await findPartner(req.body);
//   if (String(req.body.otp) !== config.defaultOtp) throw new ApiError(401, 'Incorrect OTP');
//   sendResponse(res, 200, 'Login successful', { token: signToken({ sub: String(partner._id), role: 'DELIVERY' }), profile: partner });
// }));

// // ---------- the delivery boy's app ----------
// const me = async (req) => {
//   const p = await DeliveryPartner.findById(req.user.sub).populate('zones', 'name boundary pincodes').lean();
//   if (!p?.active) throw new ApiError(403, 'Your delivery account is switched off');
//   return p;
// };
// const mine = async (req) => {
//   await me(req);
//   const order = mongoose.isValidObjectId(req.params.id) && (await Order.findOne({ _id: req.params.id, deliveryPartner: req.user.sub }));
//   if (!order) throw new ApiError(404, 'Order not found');
//   return order;
// };

// export const deliveryRoutes = express.Router();
// // the rider's own file; long identity and account numbers are shortened even for themselves
// const masked = (v) => (v ? `•••• ${String(v).slice(-4)}` : '');
// deliveryRoutes.get('/profile', asyncHandler(async (req, res) => {
//   const p = await me(req);
//   const { kyc } = await DeliveryPartner.findById(p._id).select('+kyc').lean();
//   const delivered = await Order.countDocuments({ deliveryPartner: p._id, status: { $in: ['delivered', 'return_requested', 'returned'] } });
//   sendResponse(res, 200, 'OK', { ...p, delivered, kyc: kyc && { ...kyc, aadhaar: masked(kyc.aadhaar), bank: { ...kyc.bank, account: masked(kyc.bank?.account) } } });
// }));
// deliveryRoutes.get('/documents/:key', asyncHandler(async (req, res) => sendRiderDocument(res, req.user.sub, req.params.key)));
// deliveryRoutes.get('/me', asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', { ...(await me(req)), storePhone: (await getPricing()).business.phone })));
// // ---------- pocket: pay per delivery, cash taken at the door, withdrawals ----------
// deliveryRoutes.get('/wallet', asyncHandler(async (req, res) => {
//   const p = await me(req);
//   const [{ kyc }, payouts, orders, { shop }] = await Promise.all([
//     DeliveryPartner.findById(p._id).select('+kyc').lean(),
//     Payout.find({ deliveryPartner: p._id }).sort({ createdAt: -1 }).lean(),
//     Order.find({ deliveryPartner: p._id, deliveredAt: { $ne: null } }).select('orderId deliveredAt riderPay total paymentMethod').sort({ deliveredAt: -1 }).lean(),
//     getPricing(),
//   ]);
//   const sum = (list, f) => Math.round(list.reduce((n, x) => n + (x[f] || 0), 0) * 100) / 100;
//   // the week starts on Monday, India time
//   const IST = 5.5 * 3600_000;
//   const now = new Date(Date.now() + IST);
//   const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)) - IST;
//   const week = orders.filter((o) => new Date(o.deliveredAt).getTime() >= monday);
//   const open = payouts.filter((x) => x.status === 'pending' && !x.withdrawalRequested);
//   const asked = payouts.filter((x) => x.status === 'pending' && x.withdrawalRequested);
//   const paid = payouts.filter((x) => x.status === 'settled');
//   sendResponse(res, 200, 'OK', {
//     balance: sum(open, 'payable'), requested: sum(asked, 'payable'), withdrawn: sum(paid, 'payable'), earned: sum(payouts, 'earned'),
//     minWithdrawal: shop.riderMinWithdrawal, perDelivery: shop.riderPay, weekStart: new Date(monday), weekEarnings: sum(week, 'riderPay'), weekOrders: week.length,
//     cashCollected: sum(orders.filter((o) => o.paymentMethod === 'cod'), 'total'),
//     bankOnFile: Boolean(kyc?.bank?.account || kyc?.bank?.upi),
//     withdrawals: [...asked, ...paid].map((x) => ({ _id: x._id, amount: x.payable, status: x.status === 'settled' ? 'paid' : 'requested', date: x.settledAt || x.updatedAt })),
//     statement: orders.slice(0, 100).map((o) => ({ _id: o._id, orderId: o.orderId, date: o.deliveredAt, pay: o.riderPay || 0, cash: o.paymentMethod === 'cod' ? o.total : 0 })),
//   });
// }));
// deliveryRoutes.post('/withdrawals', asyncHandler(async (req, res) => {
//   const p = await me(req);
//   const { shop } = await getPricing();
//   const asked = await Payout.findOneAndUpdate({ deliveryPartner: p._id, status: 'pending', withdrawalRequested: false, payable: { $gte: shop.riderMinWithdrawal } }, { $set: { withdrawalRequested: true } }, { new: true });
//   if (!asked) throw new ApiError(409, `You need at least ₹${shop.riderMinWithdrawal} to withdraw`);
//   await notify({ role: 'ADMIN', type: 'payout', title: 'Withdrawal requested', body: `${p.name} (delivery) asked for ₹${asked.payable}`, link: '/admin/ecommerce/payouts' });
//   sendResponse(res, 200, 'Withdrawal requested. The admin will pay it soon.', {});
// }));
// // ---------- online (with a live selfie) and order requests ----------
// deliveryRoutes.post('/selfie', selfieLimiter, selfiePhoto, asyncHandler(async (req, res) => {
//   const p = await me(req);
//   const doc = await storeSelfie(req, { deliveryPartner: p._id, astrologerName: p.name });
//   sendResponse(res, 201, 'Selfie saved', { _id: doc._id });
// }));
// deliveryRoutes.patch('/me', asyncHandler(async (req, res) => {
//   const p = await me(req);
//   if (typeof req.body?.isOnline !== 'boolean') throw new ApiError(400, 'Online or offline?');
//   if (req.body.isOnline && !p.isOnline) await useRiderSelfie(p._id, req.body.selfieId);
//   await DeliveryPartner.updateOne({ _id: p._id }, { $set: { isOnline: req.body.isOnline } });
//   sendResponse(res, 200, req.body.isOnline ? 'You are online' : 'You are offline', { ...p, isOnline: req.body.isOnline });
// }));

// deliveryRoutes.post('/location', asyncHandler(async (req, res) => {
//   const p = await me(req);
//   const spot = pointOf(req.body?.lat, req.body?.lng);
//   if (!spot) throw new ApiError(400, 'Invalid location');
//   await DeliveryPartner.updateOne({ _id: p._id }, { $set: { lat: spot[0], lng: spot[1], locatedAt: new Date() } });
//   sendResponse(res, 200, 'OK', {});
// }));

// /** Unclaimed, confirmed orders this rider may take. Nothing while offline. */
// const openFor = async (rider) => {
//   if (!rider.isOnline) return [];
//   const waiting = await Order.find({ status: 'confirmed', deliveryPartner: null, courier: { $in: [null, ''] } }).sort({ createdAt: 1 }).limit(100).lean();
//   return (await ordersFor(rider, waiting)).slice(0, 20);
// };
// deliveryRoutes.get('/requests', asyncHandler(async (req, res) => {
//   const orders = await openFor(await me(req));
//   // no name or phone until the order is accepted
//   sendResponse(res, 200, 'OK', orders.map((o) => ({ _id: o._id, orderId: o.orderId, zoneName: o.zoneName, pincode: o.pincode, awayKm: o.awayKm ?? null, items: o.items.reduce((n, i) => n + i.qty, 0), collect: o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? o.total : 0 })));
// }));
// deliveryRoutes.post('/orders/:id/accept', asyncHandler(async (req, res) => {
//   const rider = await me(req);
//   if (!rider.isOnline) throw new ApiError(409, 'Go online to accept orders');
//   const offered = (await openFor(rider)).some((o) => String(o._id) === req.params.id);
//   // one atomic update: only the first rider to tap gets it
//   const order = offered && (await Order.findOneAndUpdate({ _id: req.params.id, status: 'confirmed', deliveryPartner: null }, { $set: { deliveryPartner: rider._id, deliveryPartnerName: rider.name } }, { new: true }));
//   if (!order) throw new ApiError(409, 'Another delivery partner took this order');
//   await Order.updateOne({ _id: order._id, deliveryCode: { $in: [null, ''] } }, { $set: { deliveryCode: newDeliveryCode() } });
//   if (order.customer) await notify({ role: 'USER', id: order.customer, type: 'order', title: `Order ${order.orderId}`, body: `${rider.name} will deliver it. Your delivery code is in My Orders.`, link: '/user/shop/orders' });
//   sendResponse(res, 200, 'Order accepted', {});
// }));

// deliveryRoutes.get('/orders', asyncHandler(async (req, res) => {
//   await me(req);
//   const done = req.query.tab === 'done';
//   const orders = await Order.find({ deliveryPartner: req.user.sub, status: { $in: done ? ['delivered', 'returned', 'return_requested'] : ['placed', 'confirmed', 'shipped'] } }).sort({ updatedAt: -1 }).limit(50).lean();
//   const sellers = new Map((await Astrologer.find({ _id: { $in: orders.map((o) => o.vendorId).filter(Boolean) } }).select('name phone city').lean()).map((s) => [String(s._id), s]));
//   const { business } = await getPricing();
//   sendResponse(res, 200, 'OK', orders.map((o) => {
//     const s = sellers.get(String(o.vendorId));
//     return {
//       _id: o._id, orderId: o.orderId, status: o.status, customerName: o.customerName, customerPhone: o.customerPhone, address: o.address,
//       items: o.items.map((i) => `${i.qty} × ${i.name}`), cod: o.paymentMethod === 'cod', total: o.total, deliveredAt: o.deliveredAt, lat: o.lat, lng: o.lng,
//       collect: o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? o.total : 0, riderPay: o.riderPay || 0,
//       pickup: s ? { name: s.name, phone: s.phone, address: s.city } : { name: business.name, phone: business.phone, address: business.address },
//     };
//   }));
// }));
// deliveryRoutes.post('/orders/:id/picked', asyncHandler(async (req, res) => {
//   const order = await mine(req);
//   if (order.status !== 'confirmed') throw new ApiError(409, order.status === 'placed' ? 'The seller has not confirmed this order yet' : 'This order was already picked up');
//   await applyOrderStatus(order, { status: 'shipped', courier: 'Own delivery' });
//   sendResponse(res, 200, 'Picked up', {});
// }));
// // wrong codes are limited per order, so the code cannot be guessed
// const tries = rateLimit({ windowMs: 10 * 60_000, max: 8, keyGenerator: (req) => `${req.user.sub}:${req.params.id}`, message: { success: false, message: 'Too many wrong codes. Wait 10 minutes.' }, skipSuccessfulRequests: true });
// deliveryRoutes.post('/orders/:id/delivered', tries, asyncHandler(async (req, res) => {
//   const order = await mine(req);
//   if (order.status !== 'shipped') throw new ApiError(409, 'Pick up the order first');
//   const { deliveryCode } = await Order.findById(order._id).select('+deliveryCode').lean();
//   if (!deliveryCode || String(req.body?.code || '').trim() !== deliveryCode) throw new ApiError(400, 'Wrong delivery code. Ask the customer to open My Orders.');
//   await applyOrderStatus(order, { status: 'delivered' });
//   sendResponse(res, 200, 'Delivered', {});
// }));

// // ---------- admin ----------
// const zones = makeCrud(Zone, { search: ['name', 'pincodes'], filters: ['active'] });
// const partners = makeCrud(DeliveryPartner, { search: ['name', 'phone'], filters: ['active'], populate: [{ path: 'zones', select: 'name' }] });
// const cleaned = (crud, fix) => {
//   for (const op of ['create', 'update']) {
//     const run = crud[op];
//     crud[op] = asyncHandler(async (req, res, next) => { req.body = { ...(req.body || {}) }; fix(req.body); return run(req, res, next); });
//   }
//   return crud;
// };
// // a zone needs a boundary drawn on the map, or pincodes (typed as text), or both
// cleaned(zones, (b) => {
//   if (b.pincodes === undefined && b.boundary === undefined) return;
//   b.pincodes = [...new Set(String(b.pincodes || '').match(/\b\d{6}\b/g) || [])];
//   b.boundary = (Array.isArray(b.boundary) ? b.boundary : []).map((c) => Array.isArray(c) && pointOf(c[0], c[1])).filter(Boolean).slice(0, 100);
//   if (b.boundary.length && b.boundary.length < 3) throw new ApiError(400, 'A boundary needs at least 3 points');
//   if (!b.boundary.length && !b.pincodes.length) throw new ApiError(400, 'Draw the area on the map, or enter at least one pincode');
// });
// cleaned(partners, (b) => {
//   delete b.pending;
//   delete b.kyc;
//   if (b.active === true || b.active === 'true') b.pending = false; // switching one on approves the sign-up
//   if (b.phone === undefined) return;
//   b.phone = phoneOf(b.phone);
//   if (b.phone.length !== 10) throw new ApiError(400, 'Enter a 10-digit mobile number');
// });

// const couriers = makeCrud(CourierPartner, { search: ['name', 'phone'], filters: ['active'] });
// cleaned(couriers, (b) => {
//   if (b.trackingUrl && !/^https?:\/\//i.test(String(b.trackingUrl).trim())) throw new ApiError(400, 'The tracking link must start with http:// or https://');
// });

// export const deliveryAdmin = express.Router();
// mountCrud(deliveryAdmin, '/couriers', couriers);
// // hand an order to a third-party delivery company
// deliveryAdmin.post('/orders/:id/courier', asyncHandler(async (req, res) => {
//   const order = mongoose.isValidObjectId(req.params.id) && (await Order.findById(req.params.id));
//   if (!order) throw new ApiError(404, 'Order not found');
//   if (!['placed', 'confirmed', 'shipped'].includes(order.status)) throw new ApiError(409, 'This order is already finished');
//   const courier = mongoose.isValidObjectId(req.body?.courierId) && (await CourierPartner.findOne({ _id: req.body.courierId, active: true }).lean());
//   if (!courier) throw new ApiError(400, 'Choose a courier company');
//   const awb = String(req.body?.awb || '').trim().slice(0, 60);
//   const trackingUrl = courier.trackingUrl.replace('{awb}', encodeURIComponent(awb));
//   await Order.updateOne({ _id: order._id }, { $set: { courier: courier.name, awb, trackingUrl: courier.trackingUrl.includes('{awb}') && !awb ? '' : trackingUrl, deliveryPartner: null, deliveryPartnerName: '' } });
//   if (order.customer) await notify({ role: 'USER', id: order.customer, type: 'order', title: `Order ${order.orderId}`, body: `${courier.name} will deliver it.${awb ? ` Tracking no. ${awb}` : ''}`, link: '/user/shop/orders' });
//   sendResponse(res, 200, `Given to ${courier.name}`, {});
// }));
// mountCrud(deliveryAdmin, '/zones', zones);
// mountCrud(deliveryAdmin, '/delivery-partners', partners);
// deliveryAdmin.get('/delivery-partners/:id/kyc', riderKyc);
// deliveryAdmin.get('/delivery-partners/:id/documents/:key', riderDocument);
// deliveryAdmin.post('/delivery-partners/:id/reject', rejectRider);
// deliveryAdmin.post('/orders/:id/assign', asyncHandler(async (req, res) => {
//   const order = mongoose.isValidObjectId(req.params.id) && (await Order.findById(req.params.id));
//   if (!order) throw new ApiError(404, 'Order not found');
//   if (!['placed', 'confirmed', 'shipped'].includes(order.status)) throw new ApiError(409, 'This order is already finished');
//   const partner = await assignDelivery(order, req.body?.partnerId || null);
//   if (!partner) throw new ApiError(409, 'No online delivery boy covers this pincode right now. Choose one by name.');
//   sendResponse(res, 200, `Given to ${partner.name}`, {});
// }));
