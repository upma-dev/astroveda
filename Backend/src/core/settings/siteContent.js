import { Setting } from './setting.model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const isUrl = (u) => typeof u === 'string' && /^(\/|https?:\/\/)/.test(u.trim());
const txt = (v, fallback, len = 400) => (typeof v === 'string' ? v.slice(0, len) : fallback);
const flag = (v, fallback) => (typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : fallback);

// ---------------------------------------------------------------- landing page
export const LANDING_KEY = 'app.landing';

/** What the public website shows until the admin writes their own (Admin > Global > Landing page). */
export const LANDING_DEFAULTS = {
  hero: {
    badge: 'Verified astrologers · Genuine spiritual store',
    titleLead: 'Find your', titleHighlight: 'Samadhan', titleTail: 'in the stars',
    subtitle: 'Talk to experienced astrologers by chat, call or video, get your Kundli and AI guidance, and shop energised gemstones, rudraksha and puja essentials, all in one app.',
    primaryCta: 'Talk to an Astrologer', secondaryCta: 'Visit the Store', image: '',
  },
  show: { how: true, tools: true, services: true, astrologers: true, store: true, partners: true, finalCta: true },
  apps: { playStore: '', appStore: '' }, // store links of the mobile app; empty = "Coming soon"
  how: {
    kicker: 'How it works', title: 'Guidance in three simple steps',
    steps: [
      { title: 'Choose & book', text: 'Pick an astrologer by speciality, rating and price, then book chat, audio or video now or for later.' },
      { title: 'Pay from your wallet', text: 'Add money once and pay per minute. If an astrologer declines, you are refunded automatically.' },
      { title: 'Get your guidance', text: 'Talk it through in a private session and revisit your history any time from the app.' },
    ],
  },
  tools: {
    kicker: 'Start free', title: 'Explore your chart, no cost to begin', subtitle: 'Create a birth chart for anyone, check marriage compatibility and ask our AI astrologer. Your first chat with an astrologer is on us.',
    items: [
      { title: 'Kundli AI', text: 'A complete birth chart with planets, Dasha and Mangal Dosha, for you or anyone you choose.' },
      { title: 'Kundli Milan', text: 'Ashtakoota matching out of 36 Gunas, with Nadi, Bhakoot and Mangal Dosha checks.' },
      { title: 'AI Astrologer', text: 'Ask questions and get answers based on your own date, time and place of birth.' },
      { title: 'First chat free', text: 'New to the app? Your first chat with any astrologer is free, so you can experience the service first.' },
    ],
  },
  services: { kicker: 'Our services', title: 'Answers for every part of life', subtitle: 'Kundli, horoscope, marriage, career, numerology, vastu and more.' },
  astrologers: { kicker: 'Our experts', title: 'Meet our verified astrologers', subtitle: 'Every astrologer is checked by our team before going live.' },
  store: { kicker: 'Spiritual store', title: 'Gemstones, Rudraksha & Puja', subtitle: 'Energised, certified products delivered to your door. Some are listed by our verified astrologers.' },
  partners: {
    kicker: 'For astrologers & vendors', title: 'Grow your practice with us', subtitle: 'Reach new clients, sell your own products and manage everything from one panel.',
    items: [
      { title: 'Take consultations', text: 'Set your rate and timings, accept bookings and get paid per session.' },
      { title: 'Sell products', text: 'List gemstones, yantras and more. Shoppers see your name with a Verified Astrologer badge.' },
      { title: 'Subscription plans', text: 'Choose a plan with extra features such as better visibility for your profile.' },
    ],
    astrologerCta: 'Join as an Astrologer', vendorCta: 'Sell as a Vendor',
  },
  finalCta: { title: 'Ready for clarity?', text: 'Sign in with your mobile number and start in a minute. Questions? Ask Samadhan AI at the bottom right.', button: 'Open the App' },
  footer: {
    about: 'Astro Samadhan connects you with verified astrologers and a genuine spiritual store. Consult, explore and find your solution.',
    email: '', phone: '', whatsapp: '', address: '',
    instagram: '', facebook: '', youtube: '', x: '',
    copyright: 'Astro Samadhan. All rights reserved.',
  },
};

const cleanList = (v, fallback, n = 3) => {
  const list = Array.isArray(v) ? v : [];
  return fallback.map((d, i) => ({ title: txt(list[i]?.title, d.title, 80) || d.title, text: txt(list[i]?.text, d.text, 300) || d.text })).slice(0, n);
};

/** Merges what was saved with the defaults and forces every value to the right type. Empty text falls back to the default (except the footer contact details, which can stay empty). */
export const cleanLanding = (raw = {}) => {
  const d = LANDING_DEFAULTS;
  const pick = (obj, def, keys, len = 300) => Object.fromEntries(keys.map((k) => [k, txt(obj?.[k], def[k], len).trim() || def[k]]));
  const f = raw.footer || {};
  return {
    hero: { ...pick(raw.hero, d.hero, ['badge', 'titleLead', 'titleHighlight', 'titleTail', 'subtitle', 'primaryCta', 'secondaryCta'], 400), image: isUrl(raw.hero?.image) ? raw.hero.image.trim() : '' },
    show: Object.fromEntries(Object.keys(d.show).map((k) => [k, flag(raw.show?.[k], d.show[k])])),
    how: { ...pick(raw.how, d.how, ['kicker', 'title']), steps: cleanList(raw.how?.steps, d.how.steps) },
    tools: { ...pick(raw.tools, d.tools, ['kicker', 'title', 'subtitle']), items: cleanList(raw.tools?.items, d.tools.items, 4) },
    services: pick(raw.services, d.services, ['kicker', 'title', 'subtitle']),
    astrologers: pick(raw.astrologers, d.astrologers, ['kicker', 'title', 'subtitle']),
    store: pick(raw.store, d.store, ['kicker', 'title', 'subtitle']),
    partners: { ...pick(raw.partners, d.partners, ['kicker', 'title', 'subtitle', 'astrologerCta', 'vendorCta']), items: cleanList(raw.partners?.items, d.partners.items) },
    finalCta: pick(raw.finalCta, d.finalCta, ['title', 'text', 'button']),
    apps: { playStore: isUrl(raw.apps?.playStore) ? raw.apps.playStore.trim() : '', appStore: isUrl(raw.apps?.appStore) ? raw.apps.appStore.trim() : '' },
    footer: {
      about: txt(f.about, d.footer.about, 400).trim() || d.footer.about,
      email: txt(f.email, '', 80).trim(), phone: txt(f.phone, '', 30).trim(), whatsapp: txt(f.whatsapp, '', 30).trim(), address: txt(f.address, '', 240).trim(),
      instagram: isUrl(f.instagram) ? f.instagram.trim() : '', facebook: isUrl(f.facebook) ? f.facebook.trim() : '', youtube: isUrl(f.youtube) ? f.youtube.trim() : '', x: isUrl(f.x) ? f.x.trim() : '',
      copyright: txt(f.copyright, d.footer.copyright, 120).trim() || d.footer.copyright,
    },
  };
};

export const landingContent = async () => cleanLanding((await Setting.findOne({ key: LANDING_KEY }).lean())?.value);

// ---------------------------------------------------------------- legal pages
export const LEGAL_KEY = 'legal.pages';

const T = (text) => text.trim();
/** Starting texts so the pages are never empty. They are a template: the owner should have them checked by a lawyer and edit them in Admin > Global > Legal pages. */
export const LEGAL_DEFAULTS = {
  terms: {
    title: 'Terms & Conditions',
    content: T(`
# Acceptance of terms
By creating an account or using Astro Samadhan (the "App"), you agree to these Terms & Conditions. If you do not agree, please do not use the App.

# Our services
- Astrology consultations with independent astrologers by chat, audio call or video call.
- A store where you can buy spiritual products such as gemstones, rudraksha and puja items. Some products are listed by astrologers or vendors.

# Your account
- You must give correct details and keep your login private. You are responsible for everything done from your account.
- You must be at least 18 years old to use paid services.

# Consultations
- Astrology is a guidance service based on belief and tradition. We do not guarantee any outcome, and a consultation is not medical, legal or financial advice.
- Consultations are charged per minute from your wallet at the rate shown before you book. The time you book is the time you pay for.
- Astrologers are independent professionals. Please treat them with respect. We may suspend accounts that abuse or harass others.

# Wallet and payments
- Money added to the wallet is used for consultations and purchases. Wallet balance is not a bank deposit and cannot be withdrawn except where the law requires.
- Prices include or exclude GST as shown at checkout.

# Orders
- Orders are subject to stock and to confirmation by the seller. Delivery times are estimates.
- Please read our Refund Policy for cancellations and returns.

# Acceptable use
Do not misuse the App, attempt to break its security, post unlawful content, or use it to cheat or harm others.

# Changes and contact
We may update these terms from time to time. Continuing to use the App means you accept the updated terms. For any question, write to us using the contact details on our website.
`),
  },
  privacy: {
    title: 'Privacy Policy',
    content: T(`
# What we collect
- Account details: name, mobile number, email, date, time and place of birth, and other details you choose to add so that astrologers can help you.
- Activity: bookings, chat messages, call records, orders, wallet transactions and reviews.
- Device information needed to run the App, and notification tokens if you allow notifications.
- For astrologers and vendors: identity and business documents (such as PAN, Aadhaar, GST and bank details) used for verification and payouts.

# How we use it
- To create your account, connect you with astrologers, process payments and deliver orders.
- To send OTPs, booking updates, bills and important notices.
- To keep the App safe, prevent fraud and improve our services.

# Who can see it
- An astrologer sees your birth details and chat or call with them. Your phone number is shared only after a booking is accepted.
- Sellers see the delivery details of orders they must fulfil.
- Verification documents are seen only by our admin team.
- We do not sell your personal data. We share it only with service providers who help us run the App (for example payments, SMS, calls and delivery) or when the law requires.

# Your choices
You can view and update your profile in the App. To correct or delete your data, contact us. Some records (such as bills) must be kept for legal and tax reasons.

# Security
We use reasonable safeguards, but no system is completely secure. Please keep your login private.

# Contact
Questions about privacy? Write to us using the contact details on our website.
`),
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    content: T(`
# Consultations
- If an astrologer rejects or does not accept your booking, the full amount is returned to your wallet automatically.
- If a session cannot start or ends early because of a technical problem on our side, the unused time is refunded to your wallet.
- Time already used in a completed session is not refundable. If you are unhappy with a session, raise a complaint from the App within 48 hours and our team will review it.

# Store orders
- You can cancel an order before it is shipped, and the amount is refunded.
- After delivery, you can request a return within the return window shown for the product's category (for example 7 days), if the item is damaged, wrong or not as described.
- Items must be unused and in original packaging. Some items, such as energised or customised products, may not be returnable. This is shown on the product page.
- Approved returns are refunded to your wallet or the original payment method within 5 to 7 working days of the item reaching us.
- Cash on Delivery orders are refunded to your wallet.

# Delivery charges
Delivery, platform and COD charges are refunded only when the order is cancelled before shipping or the mistake is ours.

# How to ask
Open your order or session in the App and tap the return or complaint option, or contact us with your order or booking number.
`),
  },
};
export const LEGAL_SLUGS = Object.keys(LEGAL_DEFAULTS);

const cleanLegal = (raw = {}) => Object.fromEntries(LEGAL_SLUGS.map((k) => [k, {
  title: txt(raw[k]?.title, LEGAL_DEFAULTS[k].title, 100).trim() || LEGAL_DEFAULTS[k].title,
  content: (typeof raw[k]?.content === 'string' && raw[k].content.trim() ? raw[k].content : LEGAL_DEFAULTS[k].content).slice(0, 40000),
}]));

// the website has its own set; customers, astrologers and vendors can each have theirs. Anything not written yet shows the website's.
const AUDIENCES = ['website', 'customer', 'astrologer', 'vendor'];
const audienceOf = (req) => (AUDIENCES.includes(req.query.for) ? req.query.for : 'website');
const keyFor = (audience) => (audience === 'website' ? LEGAL_KEY : `${LEGAL_KEY}.${audience}`);

export const readLegal = async (audience = 'website') => {
  const [base, own] = await Promise.all([Setting.findOne({ key: LEGAL_KEY }).lean(), audience === 'website' ? null : Setting.findOne({ key: keyFor(audience) }).lean()]);
  const merged = Object.fromEntries(LEGAL_SLUGS.map((k) => [k, own?.value?.[k]?.content?.trim() ? own.value[k] : base?.value?.[k]]));
  return { pages: cleanLegal(merged), updatedAt: own?.updatedAt || base?.updatedAt || null };
};

/** Public: the list of legal pages (for footers and links). ?for=customer|astrologer|vendor */
export const legalList = asyncHandler(async (req, res) => {
  const { pages } = await readLegal(audienceOf(req));
  sendResponse(res, 200, 'OK', LEGAL_SLUGS.map((slug) => ({ slug, title: pages[slug].title })));
});

/** Public: one legal page. */
export const legalPage = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || '');
  if (!LEGAL_SLUGS.includes(slug)) throw new ApiError(404, 'Page not found');
  const { pages, updatedAt } = await readLegal(audienceOf(req));
  sendResponse(res, 200, 'OK', { slug, ...pages[slug], updatedAt });
});

/** Admin: all pages with the defaults filled in, so the editor never opens empty. */
export const adminLegal = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', (await readLegal(audienceOf(req))).pages));
export const saveLegal = asyncHandler(async (req, res) => {
  const value = cleanLegal(req.body);
  await Setting.findOneAndUpdate({ key: keyFor(audienceOf(req)) }, { $set: { value } }, { upsert: true });
  sendResponse(res, 200, 'Saved', value);
});

/** Admin: the landing content with defaults filled in. */
export const adminLanding = asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await landingContent()));
export const saveLanding = asyncHandler(async (req, res) => {
  const value = cleanLanding(req.body);
  await Setting.findOneAndUpdate({ key: LANDING_KEY }, { $set: { value } }, { upsert: true });
  sendResponse(res, 200, 'Saved', value);
});
