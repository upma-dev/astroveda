import { Notification } from './notification.model.js';
import { emitTo } from '../../realtime/socket.js';
import mongoose from 'mongoose';
import { pushNotifications } from './push.js';
import { sendMail } from '../mail/mail.service.js';
import { messageMail, fill } from '../mail/templates.js';
import { getPricing } from '../pricing/pricing.service.js';
import { hindiReaders, otherReaders } from '../settings/uiLanguage.js';
import { wordsIn } from '../i18n/translateText.js';

// Bookings, orders and sessions already send their own, fuller e-mails; chat, calls and daily messages come too often for a mailbox.
const NO_EMAIL = new Set(['order', 'new_order', 'booking', 'session', 'chat', 'call', 'message', 'horoscope', 'general', 'delivery']);
const MODEL = { USER: 'Customer', VENDOR: 'Astrologer' };

/** The same notification, by e-mail, to a user or astrologer who has an e-mail address. Never throws, never waits. */
const emailIt = async ({ role, id, title, body, type }) => {
  try {
    if (!id || NO_EMAIL.has(type) || !MODEL[role] || !mongoose.models[MODEL[role]]) return;
    const person = await mongoose.models[MODEL[role]].findById(id).select('email name accountType').lean();
    if (!person?.email) return;
    const { business, messages } = await getPricing();
    const tpl = messages[role === 'USER' ? 'notificationUser' : person.accountType === 'vendor' ? 'notificationVendor' : 'notificationAstrologer']; // the admin's wording, and the switch for this kind of person
    if (!tpl.enabled) return;
    const vars = { name: person.name || '', title, body: body || '' };
    const subject = fill(tpl.subject, vars);
    sendMail({ imageUrl: tpl.imageUrl, to: person.email, subject, html: messageMail({ business, title: subject, message: fill(tpl.body, vars) }) });
  } catch (e) {
    console.error('notification e-mail failed:', e.message);
  }
};

/** The words for this person: the Hindi ones when they chose Hindi in the app, translated for another language. The admin feed is shared, so it has no language of its own. */
const wordsFor = async ({ role, id, title, body, hi }) => {
  try {
    if (!id || role === 'ADMIN') return { title, body };
    const other = (await otherReaders([id])).get(String(id));
    if (other) {
      const own = await wordsIn([title, body], other, { keep: false, wait: 5000 }); // it can hold a name or an amount: not stored
      return own ? { title: own[0], body: own[1] } : { title, body };
    }
    if (!hi || !(await hindiReaders([id])).has(String(id))) return { title, body };
    const words = typeof hi === 'function' ? await hi() : hi;
    return words ? { title: words.title || title, body: words.body ?? body } : { title, body };
  } catch (e) {
    console.error('notification language failed:', e.message);
    return { title, body };
  }
};

/**
 * Saves a notification and pushes it live to the recipient's open apps (they play the notification sound).
 * `hi`: the same words in Hindi, { title, body }, or a function that makes them (called only for someone who reads Hindi).
 * Never throws: a failed notification must not break the business action that triggered it.
 */
export const notify = async ({ role, id = null, title, body = '', link = '', type = 'general', hi = null, ring = false }) => {
  try {
    const words = await wordsFor({ role, id, title, body, hi });
    const doc = await Notification.create({ recipientRole: role, recipientId: role === 'ADMIN' ? null : id, ...words, link, type, ring });
    emitTo(role, id, 'notification', doc.toObject());
    pushNotifications([doc.toObject()]);
    emailIt({ role, id, title, body, type });
  } catch (e) {
    console.error('notify failed:', e.message);
  }
};
