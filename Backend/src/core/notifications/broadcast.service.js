import { Notification } from './notification.model.js';
import { emitTo } from '../../realtime/socket.js';
import { pushNotifications } from './push.js';
import { ApiError } from '../../utils/ApiError.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';
import { Booking } from '../../modules/astrology/admin/models/booking.model.js';
import { Subscription } from '../../modules/astrology/admin/models/subscription.model.js';
import { liveSubscriptionFilter } from '../services/entitlements.service.js';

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

/** "Mr Ankit" / "Ms Priya" from the profile, "Ankit ji" when the gender is not known, '' without a name. */
export const politeName = ({ name, gender } = {}) => {
  const full = String(name || '').trim().replace(/^(mr|mrs|ms|miss|shri|smt)(\.\s*|\s+)/i, '');
  if (!full || full === 'New User') return '';
  const word = full.split(/\s+/)[0];
  const first = word[0].toUpperCase() + word.slice(1);
  return gender === 'male' ? `Mr ${first}` : gender === 'female' ? `Ms ${first}` : `${first} ji`;
};

/** Makes sure a message has the person's name: "Namaste {name}," goes on top when neither the title nor the text has {name}. */
export const withName = ({ title, body }, greet) => ({ title, body: greet && !`${title}${body}`.includes('{name}') ? `Namaste {name},\n${body}` : body });

/** Every one of these people by id, with the name to use: partners by their full name, as they present themselves. */
const namesOf = async (recipients) => {
  const ids = (role) => recipients.filter((r) => r.role === role).map((r) => r.id);
  const [customers, partners] = await Promise.all([
    Customer.find({ _id: { $in: ids('USER') } }).select('name gender').lean(),
    Astrologer.find({ _id: { $in: ids('VENDOR') } }).select('name').lean(),
  ]);
  return new Map([...customers.map((c) => [String(c._id), politeName(c)]), ...partners.map((a) => [String(a._id), String(a.name || '').trim()])]);
};

/** Puts one message in every recipient's notification feed and pushes it live to open apps. {name} becomes each person's own. Returns how many got it. */
export const deliver = async (recipients, message) => {
  const named = `${message.title}${message.body}`.includes('{name}');
  for (let i = 0; i < recipients.length; i += 500) {
    const part = recipients.slice(i, i + 500);
    const names = named ? await namesOf(part) : null;
    const forOne = (r) => { const fill = (s) => String(s || '').replaceAll('{name}', () => names.get(String(r.id)) || 'ji'); return names ? { title: fill(message.title), body: fill(message.body) } : {}; };
    const docs = await Notification.insertMany(part.map((r) => ({ recipientRole: r.role, recipientId: r.id, type: 'broadcast', ...message, ...forOne(r) })));
    for (const d of docs) emitTo(d.recipientRole, d.recipientId, 'notification', d.toObject());
    pushNotifications(docs.map((d) => d.toObject()));
  }
  return recipients.length;
};
