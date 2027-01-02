import mongoose from 'mongoose';
import { Booking } from '../astrology/admin/models/booking.model.js';
import { Message } from './message.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitTo } from '../../realtime/socket.js';
import { notify } from '../../core/notifications/notify.js';
import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
import { extendQuotes } from '../astrology/services/session.service.js';
import { getPricing } from '../../core/pricing/pricing.service.js';

/** Loads a booking the signed-in person takes part in. Chat opens when the astrologer accepts and stays readable afterwards. */
const loadBooking = async (actor, bookingId) => {
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(404, 'Chat not found');
  const b = await Booking.findById(bookingId).populate('customer', 'name').populate('astrologer', 'name');
  const mine = b && (actor.role === 'USER' ? String(b.customer._id) === actor.sub : String(b.astrologer._id) === actor.sub);
  if (!mine || !['accepted', 'completed'].includes(b.status)) throw new ApiError(404, 'Chat not found');
  return b;
};

/** Typing is allowed only while the session is accepted AND its paid time has not run out (checked on the server, never trusted from the app). */
const isLive = (b) => b.status === 'accepted' && b.phase !== 'expired' && (!b.expiresAt || b.expiresAt.getTime() > Date.now());

const peerOf = (b, actor) => (actor.role === 'USER' ? { role: 'VENDOR', id: b.astrologer._id, name: b.astrologer.name } : { role: 'USER', id: b.customer._id, name: b.customer.name });

export const getChat = async (actor, bookingId) => {
  const b = await loadBooking(actor, bookingId);
  const messages = await Message.find({ booking: b._id }).sort({ createdAt: 1 }).limit(500).lean();
  const peer = peerOf(b, actor);
  const live = isLive(b);
  const extend = actor.role === 'USER' && b.status === 'accepted' ? await extendQuotes(b, await Astrologer.findById(b.astrologer._id).select('consultationCharge')) : [];
  const pricing = await getPricing();
  return {
    booking: { _id: b._id, code: b.bookingId, mode: b.mode, status: b.status, phase: b.phase, expiresAt: b.expiresAt, graceUntil: b.graceUntil, minutes: b.durationMinutes },
    peer: { name: peer.name, role: peer.role, ...(actor.role === 'USER' ? { id: peer.id } : {}) }, messages, open: live, expired: b.status === 'accepted' && !live,
    extend, endReasons: pricing.session.endReasons, serverNow: new Date().toISOString(),
  };
};

export const sendMessage = async (actor, bookingId, rawText) => {
  const b = await loadBooking(actor, bookingId);
  if (b.status !== 'accepted') throw new ApiError(409, 'This consultation is over, so the chat is read-only');
  if (!isLive(b)) throw new ApiError(409, actor.role === 'USER' ? 'Your session time is over. Add more time to continue.' : 'The session time is over. Waiting for the user to continue.');
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  if (!text) throw new ApiError(400, 'Type a message first');
  if (text.length > 1000) throw new ApiError(400, 'Message is too long (max 1000 characters)');

  const recent = await Message.findOne({ booking: b._id, senderRole: actor.role, createdAt: { $gt: new Date(Date.now() - 2 * 60 * 1000) } }).select('_id').lean();
  const msg = await Message.create({ booking: b._id, senderRole: actor.role, senderId: actor.sub, text });
  const peer = peerOf(b, actor);
  const payload = msg.toObject();
  emitTo(peer.role, peer.id, 'chat:message', payload);
  emitTo(actor.role, actor.sub, 'chat:message', payload); // the sender's other open screens
  // one notification per burst of messages, not one per line
  if (!recent) {
    const me = actor.role === 'USER' ? b.customer.name : b.astrologer.name;
    await notify({ role: peer.role, id: peer.id, type: 'chat', title: `New message from ${me}`, hi: { title: `${me} का नया संदेश` }, body: text.slice(0, 80), link: `${peer.role === 'USER' ? '/user' : '/vendor'}/chat/${b._id}` });
  }
  return payload;
};
