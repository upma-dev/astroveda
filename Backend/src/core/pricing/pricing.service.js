import { isOwnImage } from '../../modules/uploads/upload.controller.js';
import { Setting } from '../settings/setting.model.js';

export const PRICING_KEY = 'pricing.config';

const mode = { enabled: true, perMinute: 0, minMinutes: 5 };

/** Everything the admin controls from "Price Management". perMinute 0 means "use the astrologer's own rate". */
export const PRICING_DEFAULTS = {
  consultation: { chat: { ...mode }, audio: { ...mode }, video: { ...mode }, gstPercent: 0, gstInclusive: true },
  // booking a special service: the astrologer's charge + this platform fee + GST on both; the session lasts `minutes`
  service: { platformFee: 0, gstPercent: 0, minutes: 30 },
  session: {
    refundHours: 48, // how long after a session ends the user can ask for a refund
    graceMinutes: 5, // after the time is over, how long the user has to pay and continue before the session closes
    extendOptions: [5, 10, 15, 30],
    endReasons: ['Got my answer', 'Not satisfied with the answer', 'Astrologer was slow to reply', 'Price is too high', 'Technical problem', 'Other'],
  },
  // delivery: `baseCharge` covers the first `baseKm`; after that `perKm` for every started km (0 = one flat charge)
  shop: { gstPercent: 0, gstInclusive: true, baseKm: 3, perKm: 0, storeLat: null, storeLng: null, baseCharge: 50, freeShippingAbove: 999, codCharge: 0, codEnabled: true, platformFee: 0, returnWindowDays: 7, cancelBeforeShip: true, cancelUntil: 'confirmed', cancelShipped: false, returnsEnabled: true, refundEnabled: true, riderPay: 30, riderMinWithdrawal: 100 },
  // a new user's first chat is free for this many minutes (the platform pays the astrologer); the AI answers this many questions free per day
  // wallet top-up: the smallest and largest amount, and the quick-pick buttons on the Wallet screen
  wallet: { minTopup: 10, maxTopup: 50000, quickAmounts: [100, 500, 1000, 2000] },
  freeChat: { enabled: true, minutes: 5, until: '' }, // until: last day of the offer (YYYY-MM-DD), blank = always
  // Kundli tools: price 0 = free; if a price is set it is charged from the wallet, except until the `freeUntil` date
  tools: { kundli: { enabled: true, price: 0, freeUntil: '' }, milan: { enabled: true, price: 0, freeUntil: '' }, kundliPdf: { enabled: true, price: 0, freeUntil: '', freeDownloads: 0 }, sketch: { enabled: true, price: 99, freeUntil: '' }, palm: { enabled: true, price: 49, freeUntil: '' } }, // freeDownloads: PDFs each user gets free before the price applies
  toolsGstPercent: 0, // GST added on top of the Kundli, Milan and Kundli PDF prices
  ai: { enabled: true, dailyFree: 5, freeMinutes: 10 }, // freeMinutes: how long the free AI chat stays open each day once the first question is asked (0 = no time limit)
  business: { name: 'Astro Samadhan', gstin: '', address: '', phone: '', email: '', invoicePrefix: 'AS' },
  email: { enabled: true, logoUrl: '' }, // logoUrl: the picture in the mail's header and footer; empty = the app's own logo
  // Automatic e-mails. Each one carries the bill / earning statement for that person; the admin writes the message above it.
  messages: {
    bookingScheduledUser: { enabled: true, subject: 'Your session with {astrologer} is booked ({code})', body: 'Namaste {name},\n\nYour {mode} session ({minutes} min) with {astrologer} is booked for {when}. The price summary is below.\n\nYou will get a notification when the astrologer confirms.', suggestions: [] },
    notificationUser: { enabled: true, subject: '{title}', body: 'Namaste {name},\n\n{body}', suggestions: [] },
    notificationAstrologer: { enabled: true, subject: '{title}', body: 'Namaste {name},\n\n{body}', suggestions: [] },
    notificationVendor: { enabled: true, subject: '{title}', body: 'Hello {name},\n\n{body}', suggestions: [] },
    sessionUser: { enabled: true, subject: 'Thank you for your consultation with {astrologer}', body: 'Namaste {name},\n\nThank you for consulting {astrologer} on Astro Samadhan. We hope your session ({code}) was helpful.\n\nYour bill for {minutes} minutes ({amount}) is attached.\n\nWith blessings,\nTeam Astro Samadhan', suggestions: ['Thank you for trusting us. We hope the guidance helps you. 🙏', 'We would love your feedback. Please rate your session in the app.', 'Need more guidance? Book your next session anytime from the app.', 'Your kundli report and remedies are available in the Reports section.'] },
    sessionAstrologer: { enabled: true, subject: 'Session {code} completed: you earned {earning}', body: 'Namaste {name},\n\nYour {mode} session {code} with {customer} ({minutes} min) is complete.\n\nThe statement below shows your earning after the platform commission. It will be added to your next payout.\n\nThank you for your service.\nTeam Astro Samadhan', suggestions: ['Thank you for giving your best to our users.', 'Keep your profile and timings updated to get more bookings.', 'Withdraw your earnings from the Earnings page whenever you wish.'] },
    orderPlacedUser: { enabled: true, subject: 'Your order {orderId} is confirmed', body: 'Namaste {name},\n\nThank you for shopping with us. Your order {orderId} of {total} is placed. The bill is attached.\n\nWe will update you as soon as it ships.', suggestions: ['You can track your order from My Orders in the app.', 'Need help? Reply to this e-mail and we will assist you.'] },
    orderPlacedVendor: { enabled: true, subject: 'New order {orderId}: please process it', body: 'Hello {name},\n\nYou have a new order {orderId} from {customer} worth {total}.\n\nPlease confirm and ship it soon. Your earning after commission is shown below.', suggestions: ['Please pack the product safely and add the AWB when shipping.', 'Quick shipping keeps your rating high.'] },
    orderDeliveredUser: { enabled: true, subject: 'Order {orderId} delivered', body: 'Namaste {name},\n\nYour order {orderId} has been delivered. We hope you love it! Your final bill is attached.\n\nPlease rate the product in the app.', suggestions: ['Your review helps other customers choose better.', 'Something not right? Raise a return from My Orders.'] },
    orderDeliveredVendor: { enabled: true, subject: 'Order {orderId} delivered: earning {earning}', body: 'Hello {name},\n\nOrder {orderId} to {customer} was delivered. Your earning ({earning}) is added to your next payout.\n\nThank you for selling with us.', suggestions: ['Thank you for delivering on time.'] },
  },
};

const num = (v, fallback, min = 0, max = 1e7) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const bool = (v, fallback) => (typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : fallback);
const text = (v, fallback = '', len = 2000) => (typeof v === 'string' ? v.slice(0, len) : fallback);
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const list = (v, fallback, len = 200) => (Array.isArray(v) ? v.map((x) => text(x, '', len).trim()).filter(Boolean).slice(0, 30) : fallback);

/** Merges whatever was saved with the defaults and forces every value to the right type, so a bad save can never break pricing. */
export const normalizePricing = (raw = {}, legacyShipping = {}) => {
  const d = PRICING_DEFAULTS;
  const c = raw.consultation || {};
  const modeOf = (k) => ({ enabled: bool(c[k]?.enabled, d.consultation[k].enabled), perMinute: num(c[k]?.perMinute, 0, 0, 100000), minMinutes: Math.floor(num(c[k]?.minMinutes, 5, 1, 120)) });
  const s = raw.shop || {};
  const ls = legacyShipping || {};
  const b = raw.business || {};
  const ext = Array.isArray(raw.session?.extendOptions) ? [...new Set(raw.session.extendOptions.map((x) => Math.floor(Number(x))).filter((x) => x >= 1 && x <= 240))].sort((a, z) => a - z).slice(0, 8) : [];
  return {
    consultation: { chat: modeOf('chat'), audio: modeOf('audio'), video: modeOf('video'), gstPercent: num(c.gstPercent, 0, 0, 100), gstInclusive: bool(c.gstInclusive, true), offerPercent: num(c.offerPercent, 0, 0, 90) },
    service: { platformFee: num(raw.service?.platformFee, 0, 0, 100000), gstPercent: num(raw.service?.gstPercent, 0, 0, 100), minutes: Math.floor(num(raw.service?.minutes, d.service.minutes, 5, 120)) },
    session: {
      graceMinutes: Math.floor(num(raw.session?.graceMinutes, d.session.graceMinutes, 1, 60)),
      refundHours: Math.floor(num(raw.session?.refundHours, d.session.refundHours, 0, 720)),
      extendOptions: ext.length ? ext : d.session.extendOptions,
      endReasons: list(raw.session?.endReasons, d.session.endReasons, 80).length ? list(raw.session?.endReasons, d.session.endReasons, 80) : d.session.endReasons,
    },
    shop: {
      gstPercent: num(s.gstPercent, 0, 0, 100),
      gstInclusive: bool(s.gstInclusive, true),
      baseCharge: num(s.baseCharge, num(ls.baseCharge, d.shop.baseCharge)),
      baseKm: num(s.baseKm, d.shop.baseKm, 0, 500),
      perKm: 0, // DELIVERY BOY (OFF): num(s.perKm, 0, 0, 10000) — couriers are used, so there is no distance charge
      storeLat: s.storeLat === null || s.storeLat === '' || s.storeLat === undefined ? null : num(s.storeLat, null, -90, 90),
      storeLng: s.storeLng === null || s.storeLng === '' || s.storeLng === undefined ? null : num(s.storeLng, null, -180, 180),
      freeShippingAbove: num(s.freeShippingAbove, num(ls.freeShippingAbove, d.shop.freeShippingAbove)),
      codCharge: num(s.codCharge, 0),
      codEnabled: bool(s.codEnabled, bool(ls.codEnabled, true)),
      platformFee: num(s.platformFee, 0),
      cancelBeforeShip: bool(s.cancelBeforeShip, true),
      cancelUntil: s.cancelUntil === 'placed' ? 'placed' : 'confirmed', // before shipping: till when
      cancelShipped: bool(s.cancelShipped, false),
      returnsEnabled: bool(s.returnsEnabled, true),
      refundEnabled: bool(s.refundEnabled, true), // automatic wallet refund on a customer's cancel or return
      returnWindowDays: Math.floor(num(s.returnWindowDays, d.shop.returnWindowDays, 0, 60)),
      riderPay: num(s.riderPay, d.shop.riderPay, 0, 10000), // what a delivery boy earns for one delivery
      riderMinWithdrawal: num(s.riderMinWithdrawal, d.shop.riderMinWithdrawal, 1, 100000),
    },
    wallet: (() => {
      const w = raw.wallet || {};
      const min = Math.floor(num(w.minTopup, d.wallet.minTopup, 1, 100000));
      const max = Math.max(min, Math.floor(num(w.maxTopup, d.wallet.maxTopup, 1, 1000000)));
      const quick = Array.isArray(w.quickAmounts) ? [...new Set(w.quickAmounts.map((x) => Math.floor(Number(x))).filter((x) => x >= min && x <= max))].sort((a, z) => a - z).slice(0, 6) : [];
      return { minTopup: min, maxTopup: max, quickAmounts: Array.isArray(w.quickAmounts) ? quick : d.wallet.quickAmounts.filter((x) => x >= min && x <= max) };
    })(),
    freeChat: { enabled: bool(raw.freeChat?.enabled, true), minutes: Math.floor(num(raw.freeChat?.minutes, 5, 1, 60)), until: day(raw.freeChat?.until) },
    tools: Object.fromEntries(['kundli', 'milan', 'kundliPdf', 'sketch', 'palm'].map((k) => [k, { enabled: bool(raw.tools?.[k]?.enabled, true), price: num(raw.tools?.[k]?.price, d.tools[k].price, 0, 100000), freeUntil: day(raw.tools?.[k]?.freeUntil), ...(k === 'kundliPdf' && { freeDownloads: Math.floor(num(raw.tools?.[k]?.freeDownloads, 0, 0, 1000)) }) }])),
    toolsGstPercent: num(raw.toolsGstPercent, 0, 0, 100),
    ai: { enabled: bool(raw.ai?.enabled, true), dailyFree: Math.floor(num(raw.ai?.dailyFree, 5, 0, 200)), freeMinutes: Math.floor(num(raw.ai?.freeMinutes, 10, 0, 600)) },
    business: { name: (b.name === 'Astrology Samadhan' ? '' : text(b.name, d.business.name, 80)) || d.business.name, gstin: text(b.gstin, '', 20).toUpperCase(), address: text(b.address, '', 300), phone: text(b.phone, '', 20), email: text(b.email, '', 80), invoicePrefix: text(b.invoicePrefix, 'AS', 8).toUpperCase() || 'AS' },
    email: { enabled: bool(raw.email?.enabled, true), logoUrl: isOwnImage(raw.email?.logoUrl) ? raw.email.logoUrl : '' },
    messages: Object.fromEntries(Object.keys(d.messages).map((k) => { const t = raw.messages?.[k] || {}; const df = d.messages[k]; return [k, { enabled: bool(t.enabled, df.enabled), subject: text(t.subject, df.subject, 150), body: text(t.body, df.body, 3000), imageUrl: isOwnImage(t.imageUrl) ? t.imageUrl : '', suggestions: Array.isArray(t.suggestions) ? list(t.suggestions, [], 300) : df.suggestions }]; })),
  };
};

// One read of the settings document serves every request for 30 s; saving from the admin panel clears it at once.
let cache = null;
export const clearPricingCache = () => { cache = null; };

export const getPricing = async () => {
  if (cache && cache.at > Date.now() - 30_000) return cache.value;
  const [doc, legacy] = await Promise.all([Setting.findOne({ key: PRICING_KEY }).lean(), Setting.findOne({ key: 'ecommerce.shipping' }).lean()]);
  const value = normalizePricing(doc?.value || {}, legacy?.value);
  cache = { at: Date.now(), value };
  return value;
};

export const savePricing = async (body) => {
  const legacy = (await Setting.findOne({ key: 'ecommerce.shipping' }).lean())?.value;
  const value = normalizePricing(body, legacy);
  await Setting.findOneAndUpdate({ key: PRICING_KEY }, { $set: { value } }, { upsert: true });
  clearPricingCache();
  return value;
};

export const round2 = (n) => Math.round(n * 100) / 100;

/** Splits a gross / net amount for a GST rate. Returns what the customer pays, the taxable value and the GST. */
export const withGst = (amount, percent, inclusive) => {
  if (!(percent > 0)) return { total: round2(amount), net: round2(amount), gst: 0 };
  if (inclusive) {
    const gst = round2((amount * percent) / (100 + percent));
    return { total: round2(amount), net: round2(amount - gst), gst };
  }
  const gst = round2((amount * percent) / 100);
  return { total: round2(amount + gst), net: round2(amount), gst };
};

export const discountedRate = (rate, percent) => round2(rate * (1 - Math.min(90, Math.max(0, percent || 0)) / 100));

/** Effective ₹/minute for one astrologer and mode: the admin's rate wins when it is set. */
export const ratePerMinute = (pricing, astrologer, modeKey) => {
  const m = pricing.consultation[modeKey];
  return m?.perMinute > 0 ? m.perMinute : astrologer.consultationCharge || 0;
};

/** `discountPercent` is a member's plan discount; `discountNet` is how much taxable value it took off. */
export const quoteConsultation = (pricing, astrologer, modeKey, minutes, discountPercent = 0) => {
  const full = ratePerMinute(pricing, astrologer, modeKey);
  const rate = discountedRate(full, Math.max(discountPercent || 0, pricing.consultation.offerPercent || 0)); // offer or member discount, the bigger one
  const { gstPercent, gstInclusive } = pricing.consultation;
  const q = withGst(rate * minutes, gstPercent, gstInclusive);
  const discountNet = round2(withGst(full * minutes, gstPercent, gstInclusive).net - q.net);
  return { rate, minutes, gstPercent, gstInclusive, discountNet, ...q };
};

/** What a customer pays for a special service. `net` (charge + platform fee) is the taxable value; GST is added on it. */
export const quoteService = (pricing, charge) => {
  const { platformFee, gstPercent, minutes } = pricing.service;
  const q = withGst(charge + platformFee, gstPercent, false);
  return { charge: round2(charge), platformFee: round2(platformFee), gstPercent, minutes, ...q };
};

export const istToday = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
/** What a Kundli tool costs right now, GST included: 0 while it is free (no price, or before its "free until" date). */
export const toolPrice = (pricing, key) => {
  const t = pricing.tools[key];
  return t.price > 0 && !(t.freeUntil && istToday() <= t.freeUntil) ? withGst(t.price, pricing.toolsGstPercent, false).total : 0;
};
