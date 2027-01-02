import mongoose from 'mongoose';
import { Order } from '../admin/models/order.model.js';
import { Product, ProductCategory, Coupon } from '../admin/models/catalog.model.js';
import { Setting } from '../../../core/settings/setting.model.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { config } from '../../../config/env.js';
import { ApiError } from '../../../utils/ApiError.js';
import { logTransaction, creditWallet } from '../../../core/services/wallet.service.js';
import { razorpayReady } from '../../../core/payments/razorpay.js';
import { accrueEarning /* , accrueRiderPay */ } from '../../../core/services/earnings.service.js';
import { Astrologer } from '../../astrology/admin/models/astrologer.model.js';
import { notify } from '../../../core/notifications/notify.js';
import { /* requestDelivery, */ newDeliveryCode, pincodeOf, pointOf } from '../../delivery/delivery.service.js';
import { perksFor } from '../../../core/services/entitlements.service.js';
import { getPricing, withGst, round2 } from '../../../core/pricing/pricing.service.js';
import { sendMail } from '../../../core/mail/mail.service.js';
import { orderPdf } from '../../../core/mail/pdf.js';
import { earningStatement, fill, messageMail, money, orderBill } from '../../../core/mail/templates.js';

// Legal next states for the order workflow.
export const NEXT = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
};

const defaultCommission = async () => (await Setting.findOne({ key: 'ecommerce.commission' }).lean())?.value?.productCommissionPercent ?? 10;

/** Each category's own GST / commission / return window, falling back to its parent category (empty = store default). */
const categoryRules = async (categoryIds) => {
  const ids = [...new Set(categoryIds.map(String))];
  const cats = await ProductCategory.find({ _id: { $in: ids } }).select('parent gstPercent commissionPercent returnWindowDays').lean();
  const parentIds = [...new Set(cats.map((c) => c.parent).filter(Boolean).map(String))].filter((id) => !ids.includes(id));
  const parents = parentIds.length ? await ProductCategory.find({ _id: { $in: parentIds } }).select('gstPercent commissionPercent returnWindowDays').lean() : [];
  const byId = new Map([...cats, ...parents].map((c) => [String(c._id), c]));
  return (id) => {
    const c = byId.get(String(id));
    const p = c?.parent ? byId.get(String(c.parent)) : null;
    const pick = (k) => (c?.[k] ?? p?.[k] ?? null);
    return { gst: pick('gstPercent'), commission: pick('commissionPercent'), returnDays: pick('returnWindowDays') };
  };
};

/** The vendor's commission on an order: each item uses the rate frozen when it was ordered (older orders use today's default). */
export const orderCommission = (order, fallbackPct) => {
  const base = (order.items || []).reduce((s, i) => s + i.price * i.qty, 0) || order.subtotal || 0;
  const amount = (order.items || []).reduce((s, i) => s + (i.price * i.qty * (i.commissionPercent > 0 ? i.commissionPercent : fallbackPct)) / 100, 0);
  const commission = round2(amount);
  return { commission, pct: base > 0 ? Math.round((commission / base) * 10000) / 100 : fallbackPct };
};

const restock = (order) =>
  Promise.all(order.items.filter((i) => i.product).map((i) => (i.variantId
    ? Product.updateOne({ _id: i.product, 'variants._id': i.variantId }, { $inc: { 'variants.$.stock': i.qty, stock: i.qty } })
    : Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } }))));

/**
 * Automatic e-mails for an order. kind: "Placed" | "Delivered". The customer gets the admin's message with the bill,
 * the vendor gets theirs with an earning statement.
 */
const sendOrderMails = async (kind, order) => {
  try {
    const pricing = await getPricing();
    const business = pricing.business;
    const obj = order.toObject ? order.toObject() : order;
    const invoiceNo = obj.invoiceNo || `${business.invoicePrefix}-${obj.orderId}`;
    const { commission, pct } = orderCommission(obj, await defaultCommission());
    const earning = Math.round((obj.subtotal - commission) * 100) / 100;
    const vendor = obj.vendorId ? await Astrologer.findById(obj.vendorId).select('name email') : null;
    const vars = { name: obj.customerName, customer: obj.customerName, orderId: obj.orderId, total: money(obj.total), earning: money(earning), commission: money(commission), items: obj.items.map((i) => `${i.name} × ${i.qty}`).join(', '), invoice: invoiceNo };

    const tu = pricing.messages[`order${kind}User`];
    if (tu?.enabled) {
      const pdf = await orderPdf({ business, order: obj, invoiceNo }).catch((e) => { console.error('pdf failed:', e.message); return null; });
      const title = fill(tu.subject, vars);
      const cust = await Customer.findById(obj.customer).select('email');
      sendMail({ imageUrl: tu.imageUrl, to: cust?.email, subject: title, html: messageMail({ business, title, message: fill(tu.body, vars), extraHtml: orderBill({ business, order: obj, invoiceNo, bare: true }) }), attachments: pdf ? [{ filename: `${invoiceNo}.pdf`, content: pdf }] : undefined });
    }
    const tv = pricing.messages[`order${kind}Vendor`];
    if (tv?.enabled && vendor) {
      const title = fill(tv.subject, { ...vars, name: vendor.name });
      const statement = earningStatement({ rows: [['Order', obj.orderId], ['Customer', obj.customerName], ['Items total', money(obj.subtotal)], [`Platform commission (${pct}%)`, `− ${money(commission)}`]], total: money(earning) });
      sendMail({ imageUrl: tv.imageUrl, to: vendor.email, subject: title, html: messageMail({ business, title, message: fill(tv.body, { ...vars, name: vendor.name }), extraHtml: statement }) });
    }
  } catch (e) {
    console.error('order mail failed:', e.message);
  }
};

/** Moves an order along the workflow, refunding / restocking / crediting the vendor as needed. */
export const applyOrderStatus = async (order, { status, courier, awb, returnReason }, { byCustomer = false } = {}) => {
  // only the customer's own cancel may go past "shipped", and only when the admin allows it (checked by the caller)
  if (!NEXT[order.status]?.includes(status) && !(byCustomer && status === 'cancelled' && order.status === 'shipped')) throw new ApiError(409, `Cannot move order from ${order.status} to ${status}`);
  const previous = order.status;
  order.status = status;
  order.history.push({ status, at: new Date() });
  if (status === 'shipped') {
    if (typeof courier === 'string') order.courier = courier;
    if (typeof awb === 'string') order.awb = awb;
  }
  if (status === 'return_requested') {
    // returns are allowed only inside the window set for the category (the shortest one among the items)
    const days = Math.min(...order.items.map((i) => (i.returnWindowDays ?? 7)));
    if (days <= 0 || !(await getPricing()).shop.returnsEnabled) throw new ApiError(409, 'Items in this order cannot be returned');
    const since = new Date(order.deliveredAt || order.updatedAt).getTime();
    if (Date.now() - since > days * 86_400_000) throw new ApiError(409, `The return window of ${days} day${days > 1 ? 's' : ''} for this order has ended`);
    order.returnReason = String(returnReason || '').slice(0, 300);
  }
  if (status === 'delivered' && !order.deliveredAt) order.deliveredAt = new Date();
  if (status === 'delivered' && previous === 'shipped' && order.paymentMethod === 'cod') order.paymentStatus = 'paid';

  if (['cancelled', 'returned'].includes(status)) {
    await restock(order);
    // the admin may switch the automatic refund off; a cancel by the seller or admin is always refunded
    const refund = (status === 'cancelled' && !byCustomer) || (await getPricing()).shop.refundEnabled;
    if (refund && order.paymentStatus === 'paid') {
      // the paid amount goes back to the customer's wallet; flipping the flag first means it can happen only once
      const flipped = await Order.updateOne({ _id: order._id, paymentStatus: 'paid' }, { $set: { paymentStatus: 'refunded' } });
      order.paymentStatus = 'refunded';
      if (flipped.modifiedCount && order.customer) {
        await creditWallet(order.customer, order.total);
        await logTransaction({ module: 'ecommerce', customer: order.customer, customerName: order.customerName, type: 'refund', method: 'wallet', amount: order.total, status: 'refunded', reference: order.orderId });
        // the person hears about it once the money is really back in the wallet
        await notify({ role: 'USER', id: order.customer, type: 'refund', title: 'Refund issued', body: `₹${order.total} for order ${order.orderId} was added to your wallet.`, hi: { title: 'रिफ़ंड हो गया', body: `ऑर्डर ${order.orderId} के ₹${order.total} आपके वॉलेट में जोड़ दिए गए हैं।` }, link: '/user/wallet' });
      }
    }
  }
  // DELIVERY BOY (OFF)
  // const riderDelivered = status === 'delivered' && previous === 'shipped' && order.deliveryPartner;
  // if (riderDelivered) order.riderPay = (await getPricing()).shop.riderPay;
  await order.save();
  // if (riderDelivered && order.riderPay > 0) await accrueRiderPay({ partnerId: order.deliveryPartner, name: order.deliveryPartnerName, amount: order.riderPay });
  // a confirmed order is offered to the online delivery boys of its area
  // if (status === 'confirmed' && !order.deliveryPartner) await requestDelivery(order);

  await notify({ role: 'ADMIN', type: 'order', title: `Order ${order.orderId} ${status.replace('_', ' ')}`, body: `${order.customerName}: ₹${order.total}`, link: '/admin/ecommerce/orders' });
  // keep the people involved informed (the actor of a change already knows, so only the others are pinged)
  const USER_MSG = { confirmed: 'is confirmed', shipped: 'has been shipped', delivered: 'was delivered', returned: 'return is accepted' };
  const USER_MSG_HI = { confirmed: 'आपका ऑर्डर कन्फ़र्म हो गया है।', shipped: 'आपका ऑर्डर भेज दिया गया है।', delivered: 'आपका ऑर्डर डिलीवर हो गया है।', returned: 'आपके ऑर्डर की वापसी स्वीकार हो गई है।' };
  if (USER_MSG[status] && order.customer) await notify({ role: 'USER', id: order.customer, type: 'order', title: `Order ${order.orderId}`, body: `Your order ${USER_MSG[status]}.`, hi: { title: `ऑर्डर ${order.orderId}`, body: USER_MSG_HI[status] }, link: '/user/shop/orders' });
  if (status === 'cancelled' && byCustomer && order.vendorId) await notify({ role: 'VENDOR', id: order.vendorId, type: 'order', title: 'Order cancelled', body: `${order.orderId}: cancelled by the customer${previous === 'shipped' ? ' after shipping, call the parcel back' : ''}`, hi: { title: 'ऑर्डर रद्द हुआ', body: `${order.orderId}: ग्राहक ने रद्द किया${previous === 'shipped' ? ', भेजने के बाद, पार्सल वापस मँगाएँ' : ''}` }, link: '/vendor/orders' });
  if (status === 'return_requested') {
    if (order.vendorId) await notify({ role: 'VENDOR', id: order.vendorId, type: 'order', title: 'Return requested', body: `${order.orderId}: ${order.returnReason}`, hi: { title: 'वापसी का अनुरोध' }, link: '/vendor/orders' });
  }

  // Vendor earnings are booked once, on first delivery.
  if (status === 'delivered' && previous === 'shipped' && order.vendorId) {
    const vendor = await Astrologer.findById(order.vendorId);
    const { pct } = orderCommission(order, await defaultCommission());
    if (vendor) await accrueEarning({ vendorId: vendor._id, vendorName: vendor.name, module: 'ecommerce', amount: order.subtotal, percent: pct });
  }
  // a returned parcel takes the seller's earning back (from this payout, or the next one if already paid)
  if (status === 'returned' && order.vendorId && order.deliveredAt) {
    const vendor = await Astrologer.findById(order.vendorId);
    const { pct } = orderCommission(order, await defaultCommission());
    if (vendor) await accrueEarning({ vendorId: vendor._id, vendorName: vendor.name, module: 'ecommerce', amount: -order.subtotal, percent: pct });
  }
  if (status === 'delivered' && previous === 'shipped') sendOrderMails('Delivered', order);
  return order;
};

const couponExpired = (c) => Boolean(c.expiresAt) && new Date(c.expiresAt) < new Date(new Date().toDateString());
const couponAmount = (c, subtotal) => (c.type === 'percent' ? Math.round((subtotal * Math.min(c.value, 100)) / 100) : Math.min(c.value, subtotal));
const couponOpen = { active: true, $expr: { $or: [{ $eq: ['$maxUses', 0] }, { $lt: ['$uses', '$maxUses'] }] } };

/** The offers a customer can pick in the cart. Referral codes are personal, so they are not listed. */
export const availableCoupons = async () => (await Coupon.find({ ...couponOpen, type: { $ne: 'referral' } }).select('code type value minOrder expiresAt').sort({ minOrder: 1 }).limit(50).lean()).filter((c) => !couponExpired(c)).slice(0, 10);

/** What a code would take off, without using it up; or why it cannot be used. */
const previewCoupon = async (code, subtotal) => {
  const c = await Coupon.findOne({ ...couponOpen, code: String(code).toUpperCase().trim() }).lean();
  if (!c || couponExpired(c)) return { discount: 0, couponError: 'This coupon is not valid' };
  if (subtotal < c.minOrder) return { discount: 0, couponError: `Add items worth ₹${round2(c.minOrder - subtotal)} more to use ${c.code}` };
  return { discount: couponAmount(c, subtotal), coupon: c.code };
};

const redeemCoupon = async (code, subtotal) => {
  if (!code) return { discount: 0 };
  const coupon = await Coupon.findOneAndUpdate(
    { code: String(code).toUpperCase().trim(), active: true, minOrder: { $lte: subtotal }, $expr: { $or: [{ $eq: ['$maxUses', 0] }, { $lt: ['$uses', '$maxUses'] }] } },
    { $inc: { uses: 1 } },
    { new: true }
  );
  if (!coupon || (coupon.expiresAt && new Date(coupon.expiresAt) < new Date(new Date().toDateString()))) {
    if (coupon) await Coupon.updateOne({ _id: coupon._id }, { $inc: { uses: -1 } });
    throw new ApiError(400, 'Coupon is invalid, expired or the minimum order value is not met');
  }
  return { discount: couponAmount(coupon, subtotal), coupon };
};

const unitPrice = (p, variant) => (variant && variant.price > 0 ? variant.price : p.price);
const findVariant = (p, id) => (id ? p.variants?.find((v) => String(v._id) === String(id)) : null);

/** Turns cart lines into the numbers on the bill. Pure: the same code builds the quote shown in the cart and the real order. */
export const priceLines = ({ lines, discount = 0, shop, paymentMethod }) => {
  const subtotal = round2(lines.reduce((a, l) => a + l.price * l.qty, 0));
  const disc = Math.min(round2(discount), subtotal);
  let gst = 0;
  const priced = lines.map((l) => {
    const gross = l.price * l.qty;
    const afterDiscount = subtotal > 0 ? gross - (disc * gross) / subtotal : gross;
    const g = withGst(afterDiscount, l.gstPercent, shop.gstInclusive);
    gst += g.gst;
    return { ...l, gstAmount: g.gst };
  });
  gst = round2(gst);
  const shipping = subtotal >= shop.freeShippingAbove ? 0 : shop.baseCharge;
  const codCharge = paymentMethod === 'cod' ? shop.codCharge : 0;
  const platformFee = shop.platformFee || 0;
  const total = round2(subtotal - disc + (shop.gstInclusive ? 0 : gst) + shipping + codCharge + platformFee);
  return { lines: priced, subtotal, discount: disc, gst, gstInclusive: shop.gstInclusive, shipping, codCharge, platformFee, total };
};

const parseCart = (items) => {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw new ApiError(400, 'Cart is empty or too large');
  const wanted = new Map(); // "productId:variantId" -> qty
  for (const it of items) {
    const qty = Math.floor(Number(it.qty));
    if (!mongoose.isValidObjectId(it.productId) || !(qty >= 1 && qty <= 20) || (it.variantId && !mongoose.isValidObjectId(it.variantId))) throw new ApiError(400, 'Invalid cart item');
    const key = `${it.productId}:${it.variantId || ''}`;
    wanted.set(key, (wanted.get(key) || 0) + qty);
  }
  return wanted;
};

/** Loads the cart's products and checks each line (variant chosen, enough stock). Returns lines with prices taken from the DB. */
const buildLines = async (wanted, shop, { checkStock = true } = {}) => {
  const ids = [...new Set([...wanted.keys()].map((k) => k.split(':')[0]))];
  const products = await Product.find({ _id: { $in: ids }, active: true, approval: 'approved' }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  if (byId.size !== ids.length) throw new ApiError(400, 'Some products are no longer available');
  const rulesOf = await categoryRules(products.map((p) => p.category));
  const defCommission = await defaultCommission();
  return [...wanted].map(([key, qty]) => {
    const [pid, vid] = key.split(':');
    const p = byId.get(pid);
    const variant = findVariant(p, vid);
    const rule = rulesOf(p.category);
    if (p.variants?.length && !variant) throw new ApiError(400, `Please choose an option for "${p.name}"`);
    if (vid && !variant) throw new ApiError(400, `That option of "${p.name}" is no longer available`);
    if (checkStock && (variant ? variant.stock : p.stock) < qty) throw new ApiError(409, `"${p.name}"${variant ? ` (${variant.value})` : ''} does not have enough stock`);
    return { product: p._id, vendorId: p.vendorId || null, name: p.name, qty, price: unitPrice(p, variant), variantId: variant?._id || null, variantLabel: variant ? `${variant.label}: ${variant.value}` : '', gstPercent: p.gstPercent ?? rule.gst ?? shop.gstPercent, commissionPercent: rule.commission ?? defCommission, returnWindowDays: rule.returnDays ?? shop.returnWindowDays };
  });
};

/** The store's charges with the buyer's plan perks applied. */
const shopFor = async (shop, customerId) => {
  const perks = await perksFor('user', customerId);
  return { ...shop, ...(perks.free_shipping ? { baseCharge: 0 } : {}), ...(perks.no_platform_fee ? { platformFee: 0 } : {}) };
};

/** Straight-line distance in km between two [lat, lng] points. */
export const distanceKm = ([a, b], [c, d]) => {
  const rad = (x) => (x * Math.PI) / 180;
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/**
 * The delivery charge of one shipment: from the seller's marked place (else the store's) to the customer's.
 * Without a per-km rate, or without a pickup place, it is the flat charge.
 */
const shipmentShop = async (shop, vendorId, to) => {
  if (!(shop.perKm > 0)) return { shop, km: null };
  const seller = vendorId ? await Astrologer.findById(vendorId).select('lat lng').lean() : null;
  const from = pointOf(seller?.lat, seller?.lng) || pointOf(shop.storeLat, shop.storeLng);
  if (!from || !to) return { shop, km: null, needsLocation: Boolean(from) && !to };
  const km = round2(distanceKm(from, to));
  return { shop: { ...shop, baseCharge: round2(shop.baseCharge + Math.ceil(Math.max(0, km - shop.baseKm)) * shop.perKm) }, km };
};

/** What the cart will cost (delivery, COD charge, GST), without touching stock or coupons. */
export const quoteCart = async ({ items, paymentMethod = 'cod', customerId, couponCode, lat, lng }) => {
  const shop = await shopFor((await getPricing()).shop, customerId);
  const lines = await buildLines(parseCart(items), shop);
  const groups = new Map();
  for (const l of lines) groups.set(String(l.vendorId || 'admin'), [...(groups.get(String(l.vendorId || 'admin')) || []), l]);
  // the coupon is shared between shipments by value, exactly as when the order is placed
  const all = round2(lines.reduce((a, l) => a + l.price * l.qty, 0));
  const offer = couponCode ? await previewCoupon(couponCode, all) : { discount: 0 };
  const legs = await Promise.all([...groups.values()].map(async (g) => ({ g, ...(await shipmentShop(shop, g[0].vendorId, pointOf(lat, lng))) })));
  const parts = legs.map(({ g, shop: s }) => priceLines({ lines: g, shop: s, paymentMethod, discount: all > 0 ? (offer.discount * g.reduce((a, l) => a + l.price * l.qty, 0)) / all : 0 }));
  const sum = (k) => round2(parts.reduce((a, p) => a + p[k], 0));
  return { subtotal: sum('subtotal'), shipping: sum('shipping'), codCharge: sum('codCharge'), platformFee: sum('platformFee'), gst: sum('gst'), gstInclusive: shop.gstInclusive, discount: sum('discount'), coupon: offer.coupon || '', couponError: offer.couponError || '', total: sum('total'), distanceKm: legs.some((l) => l.km !== null) ? Math.max(...legs.map((l) => l.km || 0)) : null, needsLocation: legs.some((l) => l.needsLocation), shipments: parts.length, codEnabled: shop.codEnabled, freeShippingAbove: shop.freeShippingAbove };
};

/** When an order takes the last piece, the seller (and the admin) are told at once. */
const tellOutOfStock = async (lines) => {
  for (const l of lines) {
    const p = await Product.findById(l.product).select('name stock variants vendorId').lean();
    const variant = l.variantId ? findVariant(p, l.variantId) : null;
    if (!p || (variant ? variant.stock : p.stock) > 0) continue;
    const name = variant ? `${p.name} (${variant.value})` : p.name;
    const message = { type: 'stock', title: 'Out of stock ⚠️', body: `${name} is now out of stock. Add more stock to keep selling it.`, hi: { title: 'स्टॉक ख़त्म ⚠️', body: `${name} का स्टॉक ख़त्म हो गया है। बेचते रहने के लिए और स्टॉक जोड़ें।` } };
    if (p.vendorId) await notify({ role: 'VENDOR', id: p.vendorId, ...message, link: '/vendor/products' });
    await notify({ role: 'ADMIN', ...message, link: '/admin/ecommerce/inventory' });
  }
};

/** Builds one order per vendor from a cart. Prices, stock and totals always come from the DB, never the client. */
export const placeOrders = async ({ customerId, items, address, paymentMethod, couponCode, paidOnline = false }) => {
  if (!address || typeof address.line !== 'string' || !address.line.trim()) throw new ApiError(400, 'Delivery address is required');
  if (!['cod', 'online'].includes(paymentMethod)) throw new ApiError(400, 'paymentMethod must be cod or online');

  const pricing = await getPricing();
  const { business } = pricing;
  const shop = await shopFor(pricing.shop, customerId);
  if (paymentMethod === 'cod' && !shop.codEnabled) throw new ApiError(400, 'Cash on Delivery is not available');
  // "online" is only real after Razorpay took the money (paidOnline); the free test credit exists only while Razorpay is not set up
  if (paymentMethod === 'online' && !paidOnline) {
    if (razorpayReady()) throw new ApiError(400, 'Please pay with the Pay button to place this order');
    if (!config.allowTestPayments) throw new ApiError(501, 'Online payment gateway is not configured yet');
  }

  const wanted = parseCart(items);
  const lines = await buildLines(wanted, shop);
  // the distance charge is fixed before any stock is taken
  const to = pointOf(address.lat, address.lng);
  const legs = new Map();
  for (const l of lines) {
    const key = String(l.vendorId || 'admin');
    if (!legs.has(key)) legs.set(key, await shipmentShop(shop, l.vendorId, to));
    if (legs.get(key).needsLocation) throw new ApiError(400, 'Mark your delivery location so the delivery charge can be calculated');
  }

  // Reserve stock atomically (per option when the product has options); roll back everything if any line fails.
  const reserved = [];
  try {
    for (const l of lines) {
      const r = l.variantId
        ? await Product.updateOne({ _id: l.product, variants: { $elemMatch: { _id: l.variantId, stock: { $gte: l.qty } } } }, { $inc: { 'variants.$.stock': -l.qty, stock: -l.qty } })
        : await Product.updateOne({ _id: l.product, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
      if (!r.modifiedCount) throw new ApiError(409, `"${l.name}" does not have enough stock`);
      reserved.push(l);
    }

    const groups = new Map();
    for (const l of lines) {
      const key = String(l.vendorId || 'admin');
      if (!groups.has(key)) groups.set(key, { vendorId: l.vendorId, lines: [] });
      groups.get(key).lines.push(l);
    }
    const subtotalAll = round2(lines.reduce((s, l) => s + l.price * l.qty, 0));
    const { discount: discountAll } = await redeemCoupon(couponCode, subtotalAll);

    const customer = await Customer.findById(customerId);
    const orders = [];
    for (const g of groups.values()) {
      const gSubtotal = g.lines.reduce((a, l) => a + l.price * l.qty, 0);
      const priced = priceLines({ lines: g.lines, discount: subtotalAll > 0 ? (discountAll * gSubtotal) / subtotalAll : 0, shop: legs.get(String(g.vendorId || 'admin')).shop, paymentMethod });
      const order = await Order.create({
        pincode: pincodeOf([address.line, address.pincode].filter(Boolean).join(' ')), deliveryCode: newDeliveryCode(),
        ...(pointOf(address.lat, address.lng) ? { lat: Number(address.lat), lng: Number(address.lng) } : {}),
        customer: customerId, vendorId: g.vendorId, customerName: customer.name, customerPhone: customer.phone,
        address: [address.line, address.city, address.pincode].filter(Boolean).join(', '),
        items: priced.lines.map((l) => ({ product: l.product, name: l.name, qty: l.qty, price: l.price, variantId: l.variantId, variantLabel: l.variantLabel, gstPercent: l.gstPercent, commissionPercent: l.commissionPercent, returnWindowDays: l.returnWindowDays })),
        subtotal: priced.subtotal, shipping: priced.shipping, discount: priced.discount, codCharge: priced.codCharge, platformFee: priced.platformFee, gst: priced.gst, gstInclusive: priced.gstInclusive, total: priced.total,
        paymentMethod, paymentStatus: paymentMethod === 'online' ? 'paid' : 'pending',
      });
      order.invoiceNo = `${business.invoicePrefix}-${order.orderId}`;
      await Order.updateOne({ _id: order._id }, { $set: { invoiceNo: order.invoiceNo } });
      if (paymentMethod === 'online') {
        await logTransaction({ module: 'ecommerce', customer: customer._id, customerName: customer.name, type: 'order', method: 'razorpay', amount: order.total, status: 'success', reference: order.orderId });
      }
      orders.push(order);
      await notify({ role: 'ADMIN', type: 'new_order', title: 'New order', body: `${order.orderId} from ${customer.name}: ₹${order.total}`, link: '/admin/ecommerce/orders' });
      if (order.vendorId) await notify({ role: 'VENDOR', id: order.vendorId, type: 'new_order', title: 'New order received', body: `${order.orderId}: ₹${order.total}`, hi: { title: 'नया ऑर्डर मिला' }, link: '/vendor/orders' });
      // the bill goes to the customer's e-mail straight away
      sendOrderMails('Placed', order);
    }
    await tellOutOfStock(lines).catch((e) => console.error('stock alert failed:', e.message)); // the orders stand either way
    return orders;
  } catch (e) {
    await Promise.all(reserved.map((l) => (l.variantId
      ? Product.updateOne({ _id: l.product, 'variants._id': l.variantId }, { $inc: { 'variants.$.stock': l.qty, stock: l.qty } })
      : Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } }))));
    throw e;
  }
};
