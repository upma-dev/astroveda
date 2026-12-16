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

/** Puts one message in every recipient's notification feed and pushes it live to open apps. Returns how many got it. */
export const deliver = async (recipients, message) => {
  for (let i = 0; i < recipients.length; i += 500) {
    const docs = await Notification.insertMany(recipients.slice(i, i + 500).map((r) => ({ recipientRole: r.role, recipientId: r.id, type: 'broadcast', ...message })));
    for (const d of docs) emitTo(d.recipientRole, d.recipientId, 'notification', d.toObject());
    pushNotifications(docs.map((d) => d.toObject()));
  }
  return recipients.length;
};
