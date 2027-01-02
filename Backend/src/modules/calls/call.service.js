import mongoose from 'mongoose';
import agora from 'agora-token'; // CommonJS package: no named ESM exports
const { RtcRole, RtcTokenBuilder } = agora;
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { Booking } from '../astrology/admin/models/booking.model.js';
import { CallSession } from './callSession.model.js';
import { emitTo, onSocketEvent } from '../../realtime/socket.js';
import { notify } from '../../core/notifications/notify.js';
import { pushNotifications } from '../../core/notifications/push.js';
import { hindiReaders } from '../../core/settings/uiLanguage.js';

const agoraReady = () => Boolean(config.agoraAppId && config.agoraAppCertificate);
/** Agora is the primary provider whenever it is configured; otherwise (or when forced) WebRTC is used. */
const pickProvider = () => (config.callProvider !== 'webrtc' && agoraReady() ? 'agora' : 'webrtc');

const other = (session, actor) => (String(session.caller.id) === String(actor.sub) && session.caller.role === actor.role ? session.callee : session.caller);
const isCaller = (session, actor) => String(session.caller.id) === String(actor.sub) && session.caller.role === actor.role;
const isParticipant = (session, actor) => isCaller(session, actor) || (String(session.callee.id) === String(actor.sub) && session.callee.role === actor.role);
const appLink = (role) => (role === 'VENDOR' ? '/vendor/consultations' : '/user/astrology/sessions');

const load = async (callId, actor) => {
  if (!mongoose.isValidObjectId(callId)) throw new ApiError(404, 'Call not found');
  const session = await CallSession.findById(callId);
  if (!session || !isParticipant(session, actor)) throw new ApiError(404, 'Call not found');
  return session;
};

const publicView = (s, actor) => ({
  _id: s._id, booking: s.booking, mode: s.mode, status: s.status, provider: s.provider,
  me: isCaller(s, actor) ? 'caller' : 'callee', peer: { name: other(s, actor).name, role: other(s, actor).role },
});

const timers = new Map();
const clearTimer = (id) => { clearTimeout(timers.get(String(id))); timers.delete(String(id)); };

/** Ring ran out with nobody answering. */
const expireRinging = async (callId) => {
  timers.delete(String(callId));
  const s = await CallSession.findOneAndUpdate({ _id: callId, status: 'ringing' }, { $set: { status: 'missed', endedAt: new Date() } }, { new: true });
  if (!s) return;
  emitTo(s.callee.role, s.callee.id, 'call:cancelled', { callId: s._id, reason: 'missed' });
  emitTo(s.caller.role, s.caller.id, 'call:missed', { callId: s._id });
  await notify({ role: s.caller.role, id: s.caller.id, type: 'call', title: 'No answer', body: `${s.callee.name} did not pick up`, hi: { title: 'जवाब नहीं मिला', body: `${s.callee.name} ने कॉल नहीं उठाई` }, link: appLink(s.caller.role) });
  await notify({ role: s.callee.role, id: s.callee.id, type: 'call', title: 'Missed call', body: `${s.caller.name} tried to call you`, hi: { title: 'मिस्ड कॉल', body: `${s.caller.name} ने आपको कॉल किया था` }, link: appLink(s.callee.role) });
};

export const startCall = async (actor, bookingId) => {
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(400, 'Invalid booking');
  const booking = await Booking.findById(bookingId).populate('customer', 'name').populate('astrologer', 'name');
  if (!booking) throw new ApiError(404, 'Booking not found');
  const byUser = actor.role === 'USER' && String(booking.customer._id) === actor.sub;
  const byVendor = actor.role === 'VENDOR' && String(booking.astrologer._id) === actor.sub;
  if (!byUser && !byVendor) throw new ApiError(404, 'Booking not found');
  if (booking.status !== 'accepted') throw new ApiError(409, 'Calls can only be started for accepted bookings');
  if (!['audio', 'video'].includes(booking.mode)) throw new ApiError(409, 'This is a chat consultation');

  const busy = await CallSession.findOne({ booking: booking._id, status: { $in: ['ringing', 'active'] } });
  if (busy) {
    // A ring that outlived its timer (e.g. after a server restart) must not block new calls forever.
    if (busy.status === 'ringing' && Date.now() - busy.createdAt.getTime() > config.callRingTimeoutMs + 5000) await expireRinging(busy._id);
    else return { session: busy, existing: true };
  }

  const caller = byUser ? { role: 'USER', id: booking.customer._id, name: booking.customer.name } : { role: 'VENDOR', id: booking.astrologer._id, name: booking.astrologer.name };
  const callee = byUser ? { role: 'VENDOR', id: booking.astrologer._id, name: booking.astrologer.name } : { role: 'USER', id: booking.customer._id, name: booking.customer.name };
  const session = await CallSession.create({ booking: booking._id, mode: booking.mode, caller, callee, provider: pickProvider(), channel: `call_${new mongoose.Types.ObjectId()}` });

  emitTo(callee.role, callee.id, 'call:incoming', { callId: session._id, bookingId: booking._id, mode: session.mode, from: { name: caller.name, role: caller.role } });
  // the phone rings even when the app is closed; tapping it opens the accept screen
  const hindi = await hindiReaders([callee.id]).then((ids) => ids.size > 0, () => false);
  const words = hindi ? { title: `${session.mode === 'video' ? 'वीडियो' : 'ऑडियो'} कॉल आ रही है`, body: `${caller.name} आपको कॉल कर रहे हैं। जवाब देने के लिए टैप करें।` } : { title: `Incoming ${session.mode} call`, body: `${caller.name} is calling you. Tap to answer.` };
  pushNotifications([{ _id: session._id, recipientRole: callee.role, recipientId: callee.id, type: 'incoming_call', ...words, link: `${appLink(callee.role)}?call=${session._id}` }]);
  timers.set(String(session._id), setTimeout(() => expireRinging(session._id).catch(() => {}), config.callRingTimeoutMs).unref());
  return { session, existing: false };
};

export const answerCall = async (actor, callId) => {
  const s = await load(callId, actor);
  if (isCaller(s, actor)) throw new ApiError(403, 'You started this call');
  const upd = await CallSession.findOneAndUpdate({ _id: s._id, status: 'ringing' }, { $set: { status: 'active', answeredAt: new Date() } }, { new: true });
  if (!upd) throw new ApiError(409, 'This call is no longer ringing');
  clearTimer(s._id);
  emitTo(s.caller.role, s.caller.id, 'call:answered', { callId: s._id });
  emitTo(s.callee.role, s.callee.id, 'call:handled', { callId: s._id }); // dismiss the ring on the callee's other devices
  return upd;
};

export const declineCall = async (actor, callId) => {
  const s = await load(callId, actor);
  if (isCaller(s, actor)) throw new ApiError(403, 'Use end to cancel your own call');
  const upd = await CallSession.findOneAndUpdate({ _id: s._id, status: 'ringing' }, { $set: { status: 'declined', endedAt: new Date() } }, { new: true });
  if (!upd) throw new ApiError(409, 'This call is no longer ringing');
  clearTimer(s._id);
  emitTo(s.caller.role, s.caller.id, 'call:declined', { callId: s._id });
  await notify({ role: s.caller.role, id: s.caller.id, type: 'call', title: 'Call declined', body: `${s.callee.name} declined your call`, hi: { title: 'कॉल अस्वीकार हुई', body: `${s.callee.name} ने आपकी कॉल अस्वीकार कर दी` }, link: appLink(s.caller.role) });
  emitTo(s.callee.role, s.callee.id, 'call:handled', { callId: s._id });
  return upd;
};

/** Caller hangs up before answer (cancel) or either side ends an active call. */
export const endCall = async (actor, callId) => {
  const s = await load(callId, actor);
  if (!['ringing', 'active'].includes(s.status)) return s; // already finished: ending twice is harmless
  const now = new Date();
  if (s.status === 'ringing') {
    if (!isCaller(s, actor)) throw new ApiError(409, 'Decline the call instead');
    const upd = await CallSession.findOneAndUpdate({ _id: s._id, status: 'ringing' }, { $set: { status: 'cancelled', endedAt: now } }, { new: true });
    clearTimer(s._id);
    if (upd) {
      emitTo(s.callee.role, s.callee.id, 'call:cancelled', { callId: s._id, reason: 'cancelled' });
      await notify({ role: s.callee.role, id: s.callee.id, type: 'call', title: 'Missed call', body: `${s.caller.name} called you`, hi: { title: 'मिस्ड कॉल', body: `${s.caller.name} ने आपको कॉल किया था` }, link: appLink(s.callee.role) });
    }
    return upd || s;
  }
  const durationSec = Math.max(0, Math.round((now - s.answeredAt) / 1000));
  const upd = await CallSession.findOneAndUpdate({ _id: s._id, status: 'active' }, { $set: { status: 'ended', endedAt: now, durationSec } }, { new: true });
  if (upd) {
    const peer = other(s, actor);
    const me = isCaller(s, actor) ? s.caller : s.callee;
    emitTo(peer.role, peer.id, 'call:ended', { callId: s._id, durationSec });
    await notify({ role: peer.role, id: peer.id, type: 'call', title: 'Call ended', body: `${me.name} ended the call after ${Math.floor(durationSec / 60)} min ${durationSec % 60} s`, hi: { title: 'कॉल समाप्त', body: `${me.name} ने ${Math.floor(durationSec / 60)} मिनट ${durationSec % 60} सेकंड बाद कॉल समाप्त की` }, link: appLink(peer.role) });
  }
  return upd || s;
};

/** Agora could not connect on one side: both sides move to the WebRTC fallback. */
export const switchToWebrtc = async (actor, callId) => {
  const s = await load(callId, actor);
  if (!['ringing', 'active'].includes(s.status)) throw new ApiError(409, 'Call already finished');
  if (s.provider === 'webrtc') return s;
  s.provider = 'webrtc';
  await s.save();
  for (const p of [s.caller, s.callee]) emitTo(p.role, p.id, 'call:fallback', { callId: s._id });
  return s;
};

export const iceServers = () => [
  { urls: config.stunUrls },
  ...(config.turn.urls.length ? [{ urls: config.turn.urls, username: config.turn.username, credential: config.turn.credential }] : []),
];

/** Everything the app needs to join: provider, Agora token (when Agora is the provider) and ICE servers (fallback). */
export const joinInfo = async (actor, callId) => {
  const s = await load(callId, actor);
  if (!['ringing', 'active'].includes(s.status)) throw new ApiError(409, 'Call already finished');
  const info = { ...publicView(s, actor), iceServers: iceServers(), agora: null };
  if (s.provider === 'agora') {
    const uid = isCaller(s, actor) ? 1 : 2;
    const ttl = 2 * 60 * 60;
    info.agora = { appId: config.agoraAppId, channel: s.channel, uid, token: RtcTokenBuilder.buildTokenWithUid(config.agoraAppId, config.agoraAppCertificate, s.channel, uid, RtcRole.PUBLISHER, ttl, ttl) };
  }
  return info;
};

export const getCall = async (actor, callId) => publicView(await load(callId, actor), actor);

// WebRTC fallback signalling: relay offers / answers / ICE candidates to the other participant only.
onSocketEvent('webrtc:signal', async (user, payload = {}) => {
  const s = await load(payload.callId, user);
  if (!['ringing', 'active'].includes(s.status)) throw new Error('Call already finished');
  const peer = other(s, user);
  emitTo(peer.role, peer.id, 'webrtc:signal', { callId: s._id, data: payload.data });
});
