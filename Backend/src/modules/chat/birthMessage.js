import { Customer } from '../astrology/admin/models/customer.model.js';
import { Message } from './message.model.js';
import { emitTo } from '../../realtime/socket.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 1995-03-12 -> 12 March 1995 (anything else is shown as typed). */
export const niceDate = (dob) => {
  const m = String(dob || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] || m[2]} ${m[1]}` : String(dob || '').trim();
};

/** 16:30 -> 4:30 PM (anything else is shown as typed). */
export const niceTime = (t) => {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return String(t || '').trim();
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** The words of the first chat message: who the user is and when and where they were born. */
export const birthText = (c) => [
  'Namaste, these are my birth details for the kundli:',
  `Name: ${c.name || 'Not given'}`,
  `Date of birth: ${niceDate(c.dob) || 'Not given'}`,
  `Time of birth: ${niceTime(c.birthTime) || 'Not given'}`,
  `Place of birth: ${[c.birthPlace, c.city].find((x) => String(x || '').trim()) || 'Not given'}`,
].join('\n');

/**
 * When the astrologer accepts a chat, the user's name, date, time and place of birth go into the chat as the user's first message,
 * so the astrologer starts with everything in front of them. Never throws: a failed message must not undo the accepted booking.
 */
export const postBirthDetails = async (booking) => {
  try {
    if (booking.mode !== 'chat') return null;
    const c = await Customer.findById(booking.customer).select('name dob birthTime birthPlace city').lean();
    if (!c) return null;
    const msg = await Message.create({ booking: booking._id, senderRole: 'USER', senderId: booking.customer, kind: 'birth', text: birthText(c) });
    const payload = msg.toObject();
    emitTo('VENDOR', booking.astrologer, 'chat:message', payload);
    emitTo('USER', booking.customer, 'chat:message', payload);
    return payload;
  } catch (e) {
    console.error('birth details message failed:', e.message);
    return null;
  }
};
