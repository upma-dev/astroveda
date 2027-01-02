import { Notification } from './notification.model.js';
import { emitTo } from '../../realtime/socket.js';
import { pushNotifications } from './push.js';
import { ApiError } from '../../utils/ApiError.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';
import { Booking } from '../../modules/astrology/admin/models/booking.model.js';
import { Subscription } from '../../modules/astrology/admin/models/subscription.model.js';
import { liveSubscriptionFilter } from '../services/entitlements.service.js';
import { hindiReaders, otherReaders } from '../settings/uiLanguage.js';
import { wordsIn } from '../i18n/translateText.js';
import { inHindi } from './hindi.js';

export const THEMES = ['royal', 'festive', 'saffron', 'emerald', 'midnight', 'sunrise', 'ocean', 'lotus', 'cosmic', 'shayari'];

const users = async (filter = {}) => (await Customer.find({ status: 'active', ...filter }).select('_id').lean()).map((c) => ({ role: 'USER', id: c._id }));
const partners = async (filter) => (await Astrologer.find({ status: 'approved', ...filter }).select('_id').lean()).map((a) => ({ role: 'VENDOR', id: a._id }));

/** Who currently holds a plan of this audience (or one particular plan). */
const subscribers = async (filter) => {
  const q = { ...liveSubscriptionFilter(), ...filter };
  const [customers, astrologers] = await Promise.all([Subscription.distinct('customer', q), Subscription.distinct('astrologer', q)]);
  return [
    ...(customers.length ? await users({ _id: { $in: customers } }) : []),
    ...(astrologers.length ? await partners({ _id: { $in: astrologers } }) : []),
  ];
};

export const AUDIENCE_RESOLVERS = {
  all_users: () => users(),
  all_astrologers: () => partners({ accountType: { $ne: 'vendor' } }),
  all_vendors: () => partners({ accountType: 'vendor' }),
  user_subscribers: () => subscribers({ audience: 'user' }),
  astrologer_subscribers: () => subscribers({ audience: 'astrologer' }),
  plan_subscribers: ({ plan }) => {
    if (!plan) throw new ApiError(400, 'Choose the plan whose subscribers should get this');
    return subscribers({ plan });
  },
  // everyone who has had a consultation with this astrologer
  my_clients: async ({ astrologer }) => users({ _id: { $in: await Booking.distinct('customer', { astrologer, status: { $in: ['accepted', 'completed'] } }) } }),
};

/** "Mr Ankit" / "Ms Priya" from the profile, "Ankit ji" when the gender is not known, "Ankit जी" in Hindi, '' without a name. */
export const politeName = ({ name, gender } = {}, hindi = false) => {
  const full = String(name || '').trim().replace(/^(mr|mrs|ms|miss|shri|smt)(\.\s*|\s+)/i, '');
  if (!full || full === 'New User') return '';
  const word = full.split(/\s+/)[0];
  const first = word[0].toUpperCase() + word.slice(1);
  if (hindi) return `${first} जी`;
  return gender === 'male' ? `Mr ${first}` : gender === 'female' ? `Ms ${first}` : `${first} ji`;
};

/** Makes sure a message has the person's name: "Namaste {name}," goes on top when neither the title nor the text has {name}. */
export const withName = ({ title, body }, greet, hindi = false) => ({ title, body: greet && !`${title}${body}`.includes('{name}') ? `${hindi ? 'नमस्ते' : 'Namaste'} {name},\n${body}` : body });

/** Every one of these people by id, with the name to use: partners by their full name, as they present themselves. */
const namesOf = async (recipients, hindi) => {
  const ids = (role) => recipients.filter((r) => r.role === role).map((r) => r.id);
  const [customers, partners] = await Promise.all([
    Customer.find({ _id: { $in: ids('USER') } }).select('name gender').lean(),
    Astrologer.find({ _id: { $in: ids('VENDOR') } }).select('name').lean(),
  ]);
  return new Map([...customers.map((c) => [String(c._id), politeName(c, hindi.has(String(c._id)))]), ...partners.map((a) => [String(a._id), String(a.name || '').trim()])]);
};

/** A message in another language, paragraph by paragraph (the daily ones repeat from person to person). With `own` its title and first paragraph can hold a name: those are not stored. {} when it cannot be had. */
const messageIn = async (lang, message, own) => {
  const [first = '', ...rest] = String(message.body || '').split(/\n\s*\n/);
  const [head, more] = await Promise.all([
    wordsIn([message.title, first, message.ctaLabel], lang, { keep: !own, wait: 20_000 }),
    rest.length ? wordsIn(rest, lang, { wait: 20_000 }) : [],
  ]);
  return head && more ? { title: head[0], body: [head[1], ...more].join('\n\n'), ...(message.ctaLabel ? { ctaLabel: head[2] } : {}) } : {};
};

/** Puts one message in every recipient's notification feed and pushes it live to open apps. {name} becomes each person's own. Returns how many got it.
 * People who chose another language than English get it in theirs. `own`: made for this person, in Hindi already when they read Hindi. */
export const deliver = async (recipients, { own = false, ...message }) => {
  let translated; // made once, and only when somebody reads Hindi
  const inTheirs = () => (translated ||= inHindi([message.title, message.body, message.ctaLabel]).then((t) => (t ? { title: t[0], body: t[1], ...(message.ctaLabel ? { ctaLabel: t[2] } : {}) } : {})));
  const byLang = new Map(); // the same for the other languages
  const named = `${message.title}${message.body}`.includes('{name}');
  for (let i = 0; i < recipients.length; i += 500) {
    const part = recipients.slice(i, i + 500);
    const hindi = own ? new Set() : await hindiReaders(part.map((r) => r.id));
    const words = hindi.size ? { ...message, ...(await inTheirs()) } : message;
    const other = await otherReaders(part.map((r) => r.id));
    for (const lang of new Set(other.values())) if (!byLang.has(lang)) byLang.set(lang, { ...message, ...(await messageIn(lang, message, own)) });
    const names = named ? await namesOf(part, hindi) : null;
    const forOne = (r) => {
      const hi = hindi.has(String(r.id));
      const m = hi ? words : byLang.get(other.get(String(r.id))) || message;
      const fill = (s) => String(s || '').replaceAll('{name}', () => names.get(String(r.id)) || (hi ? 'जी' : 'ji'));
      return names ? { ...m, title: fill(m.title), body: fill(m.body) } : m;
    };
    const docs = await Notification.insertMany(part.map((r) => ({ recipientRole: r.role, recipientId: r.id, type: 'broadcast', ...forOne(r) })));
    for (const d of docs) emitTo(d.recipientRole, d.recipientId, 'notification', d.toObject());
    pushNotifications(docs.map((d) => d.toObject()));
  }
  return recipients.length;
};
