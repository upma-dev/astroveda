import mongoose from 'mongoose';
import { Booking } from '../admin/models/booking.model.js';
import { Astrologer } from '../admin/models/astrologer.model.js';
import { Customer } from '../admin/models/customer.model.js';
import { CallSession } from '../../calls/callSession.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { creditWallet, debitWallet, logTransaction } from '../../../core/services/wallet.service.js';
import { accrueEarning } from '../../../core/services/earnings.service.js';
import { perksFor } from '../../../core/services/entitlements.service.js';
import { notify } from '../../../core/notifications/notify.js';
import { inHindi } from '../../../core/notifications/hindi.js';
import { emitTo, broadcastBusy } from '../../../realtime/socket.js';
import { getPricing, quoteConsultation } from '../../../core/pricing/pricing.service.js';
import { sendMail, astrologerPhoto } from '../../../core/mail/mail.service.js';
import { consultationPdf } from '../../../core/mail/pdf.js';
import { consultationBill, earningStatement, fill, messageMail, money, paidText } from '../../../core/mail/templates.js';

const SWEEP_MS = 15_000;

/** Prices of the "continue" options, so the app can show "+10 min = ₹X" before the user pays. */
export const extendQuotes = async (booking, astrologer) => {
  const pricing = await getPricing();
  const { consultation_discount: off } = await perksFor('user', booking.customer?._id || booking.customer);
  return pricing.session.extendOptions.map((m) => {
    const q = quoteConsultation(pricing, astrologer, booking.mode, m, off);
    return { minutes: m, amount: q.total, rate: q.rate };
  });
};

const clock = (b) => ({ bookingId: b._id, code: b.bookingId, expiresAt: b.expiresAt, graceUntil: b.graceUntil, phase: b.phase, minutes: b.durationMinutes });

/** Works out whether this astrologer is in a live consultation right now and tells the user apps. */
export const announceBusy = async (astrologerId) => {
  try { broadcastBusy(astrologerId, Boolean(await Booking.exists({ astrologer: astrologerId, status: 'accepted', phase: 'live', expiresAt: { $gt: new Date() } }))); } catch { /* the tag just updates on the next load */ }
};

/** Time ran out: the chat is locked and the user is asked to pay and continue, or to end it. */
export const expireSession = async (booking) => {
  const pricing = await getPricing();
  const now = new Date();
  const b = await Booking.findOneAndUpdate(
    { _id: booking._id, status: 'accepted', phase: 'live', expiresAt: { $lte: now } },
    { $set: { phase: 'expired', expiredAt: now, graceUntil: new Date(now.getTime() + pricing.session.graceMinutes * 60_000) } },
    { new: true }
  ).populate('customer', 'name').populate('astrologer', 'name consultationCharge');
  if (!b) return null;
  announceBusy(b.astrologer._id);

  // a call still running past the bought time ends with the session
  const calls = await CallSession.find({ booking: b._id, status: { $in: ['ringing', 'active'] } });
  for (const c of calls) {
    const durationSec = c.answeredAt ? Math.max(0, Math.round((now - c.answeredAt) / 1000)) : 0;
    await CallSession.updateOne({ _id: c._id, status: c.status }, { $set: { status: c.status === 'active' ? 'ended' : 'cancelled', endedAt: now, durationSec } });
    for (const p of [c.caller, c.callee]) emitTo(p.role, p.id, c.status === 'active' ? 'call:ended' : 'call:cancelled', { callId: c._id, durationSec, reason: 'time_over' });
  }

  const quotes = await extendQuotes(b, b.astrologer);
  const payload = { ...clock(b), extend: quotes, graceMinutes: pricing.session.graceMinutes, mode: b.mode };
  emitTo('USER', b.customer._id, 'session:expired', payload);
  emitTo('VENDOR', b.astrologer._id, 'session:expired', payload);
  const cheapest = quotes[0];
  await notify({ role: 'USER', id: b.customer._id, type: 'session', title: 'Session time is over', body: cheapest ? `Continue with ${b.astrologer.name} for ${cheapest.minutes} more min at ${money(cheapest.amount)}, or end the session.` : 'Your session time is over.', hi: { title: 'सेशन का समय पूरा हुआ', body: cheapest ? `${b.astrologer.name} से ${cheapest.minutes} मिनट और बात करें, ${money(cheapest.amount)} में, या सेशन समाप्त करें।` : 'आपके सेशन का समय पूरा हो गया है।' }, link: b.mode === 'chat' ? `/user/chat/${b._id}` : '/user/astrology/sessions' });
  await notify({ role: 'VENDOR', id: b.astrologer._id, type: 'session', title: 'Session time is over', body: `${b.customer.name}'s ${b.durationMinutes} min session ended. Waiting for the user to continue.`, hi: { title: 'सेशन का समय पूरा हुआ', body: `${b.customer.name} का ${b.durationMinutes} मिनट का सेशन पूरा हुआ। यूज़र के आगे बढ़ाने का इंतज़ार है।` }, link: `/vendor/chat/${b._id}` });
  await notify({ role: 'ADMIN', type: 'session', title: 'Session time over', body: `${b.bookingId}: ${b.customer.name} with ${b.astrologer.name} (${b.durationMinutes} min)`, link: '/admin/astrology/consultations' });
  return b;
};

/** The user pays (wallet) for more minutes at the admin's rate and the chat reopens. */
export const extendSession = async (customerId, bookingId, minutesRaw) => {
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(404, 'Booking not found');
  const minutes = Math.floor(Number(minutesRaw));
  const pricing = await getPricing();
  if (!pricing.session.extendOptions.includes(minutes)) throw new ApiError(400, 'Choose one of the available time options');
  const b = await Booking.findOne({ _id: bookingId, customer: customerId, status: 'accepted' }).populate('customer', 'name email').populate('astrologer', 'name consultationCharge');
  if (!b) throw new ApiError(409, 'This session is already over');
  const q = quoteConsultation(pricing, b.astrologer, b.mode, minutes, (await perksFor('user', customerId)).consultation_discount);

  if (q.total > 0) await debitWallet(customerId, q.total);
  const now = new Date();
  const from = b.expiresAt && b.expiresAt > now && b.phase === 'live' ? b.expiresAt : now;
  const next = new Date(from.getTime() + minutes * 60_000);
  const upd = await Booking.findOneAndUpdate(
    { _id: b._id, status: 'accepted', expiresAt: b.expiresAt },
    { $set: { phase: 'live', expiresAt: next, graceUntil: null, expiredAt: null }, $inc: { durationMinutes: minutes, amount: q.total, baseAmount: q.net, gst: q.gst, discountNet: q.discountNet, extendedMinutes: minutes }, $push: { extensions: { minutes, amount: q.total } } },
    { new: true }
  );
  if (!upd) {
    if (q.total > 0) await creditWallet(customerId, q.total); // never keep money for time that was not added
    throw new ApiError(409, 'This session changed or ended. Please try again.');
  }
  if (q.total > 0) await logTransaction({ module: 'astrology', customer: customerId, customerName: b.customer.name, type: 'consultation', method: 'wallet', amount: q.total, status: 'success', reference: `${b.bookingId}-EXT` });
  const payload = { ...clock(upd), mode: upd.mode, addedMinutes: minutes, amount: q.total };
  emitTo('USER', customerId, 'session:extended', payload);
  emitTo('VENDOR', b.astrologer._id, 'session:extended', payload);
  await notify({ role: 'VENDOR', id: b.astrologer._id, type: 'session', title: 'Session extended', body: `${b.customer.name} added ${minutes} more min (${money(q.total)}). You can continue the chat.`, hi: { title: 'सेशन बढ़ाया गया', body: `${b.customer.name} ने ${minutes} मिनट और जोड़े हैं (${money(q.total)})। आप चैट जारी रख सकते हैं।` }, link: `/vendor/chat/${b._id}` });
  await notify({ role: 'ADMIN', type: 'payment', title: 'Session extended', body: `${b.bookingId}: +${minutes} min, ${money(q.total)} paid by ${b.customer.name}`, link: '/admin/astrology/consultations' });
  return upd;
};

const REASON_MAX = 120;

/**
 * Ends an accepted session once (atomic): books the astrologer's earning, closes calls, tells everybody, sends the bill and the
 * admin's thank-you message. `endedBy`: user | astrologer | system | admin.
 */
export const finishSession = async ({ bookingId, filter = {}, endedBy, reason = '', comment = '' }) => {
  const now = new Date();
  const b = await Booking.findOneAndUpdate(
    { _id: bookingId, ...filter, status: 'accepted' },
    { $set: { status: 'completed', endedBy, endReason: String(reason).slice(0, REASON_MAX), endComment: String(comment).slice(0, 500), phase: 'live', graceUntil: null } },
    { new: true }
  ).populate('customer', 'name email').populate('astrologer', 'name email commissionPercent imageUrl');
  if (!b) throw new ApiError(409, 'Only accepted bookings can be completed');
  announceBusy(b.astrologer._id);

  await Astrologer.updateOne({ _id: b.astrologer._id }, { $inc: { totalConsultations: 1 } });
  // the astrologer earns on the full price (a member's discount is the platform's cost), at their plan's lower commission if any
  const { reduced_commission: planPct } = await perksFor('astrologer', b.astrologer._id);
  const commissionPct = Math.min(b.astrologer.commissionPercent || 0, planPct ?? 100);
  const earnBase = (b.baseAmount > 0 ? b.baseAmount : b.amount) - (b.platformFee || 0) + (b.discountNet || 0); // the platform fee is not the astrologer's
  if (earnBase > 0) {
    await accrueEarning({ vendorId: b.astrologer._id, vendorName: b.astrologer.name, module: 'astrology', amount: earnBase, percent: commissionPct });
  }
  for (const c of await CallSession.find({ booking: b._id, status: { $in: ['ringing', 'active'] } })) {
    const durationSec = c.answeredAt ? Math.max(0, Math.round((now - c.answeredAt) / 1000)) : 0;
    await CallSession.updateOne({ _id: c._id, status: c.status }, { $set: { status: c.status === 'active' ? 'ended' : 'cancelled', endedAt: now, durationSec } });
    for (const p of [c.caller, c.callee]) emitTo(p.role, p.id, c.status === 'active' ? 'call:ended' : 'call:cancelled', { callId: c._id, durationSec });
  }

  const pricing = await getPricing();
  const invoiceNo = `${pricing.business.invoicePrefix}-${b.bookingId}`;
  await Booking.updateOne({ _id: b._id }, { $set: { invoiceNo } });
  b.invoiceNo = invoiceNo;

  const done = { bookingId: b._id, code: b.bookingId, endedBy, reason: b.endReason };
  emitTo('USER', b.customer._id, 'session:ended', done);
  emitTo('VENDOR', b.astrologer._id, 'session:ended', done);

  const who = { user: b.customer.name, system: 'the system (time over)', astrologer: b.astrologer.name, admin: 'the admin' }[endedBy] || endedBy;
  const whoHi = { system: 'सिस्टम (समय पूरा)', admin: 'एडमिन' }[endedBy] || who;
  await notify({ role: 'USER', id: b.customer._id, type: 'booking', title: 'Session completed', body: 'How was your consultation? Rate it to help others. Your bill was sent to your e-mail.', hi: { title: 'सेशन पूरा हुआ', body: 'आपका परामर्श कैसा रहा? रेटिंग दें, इससे दूसरों को मदद मिलेगी। आपका बिल ई-मेल पर भेज दिया गया है।' }, link: '/user/astrology/sessions' });
  if (endedBy !== 'admin') await notify({ role: 'USER', id: b.customer._id, type: 'booking', title: `Aur sawaal hain, ${String(b.customer.name || '').split(' ')[0] || 'ji'}?`, body: `${b.astrologer.name} se dobara baat karne ke liye yahan tap karein.`, hi: { title: b.customer.name ? `और सवाल हैं, ${b.customer.name.trim().split(' ')[0]} जी?` : 'और सवाल हैं?', body: `${b.astrologer.name} से दोबारा बात करने के लिए यहाँ टैप करें।` }, link: `/user/astrology/astrologers/${b.astrologer._id}` });
  if (endedBy !== 'astrologer') await notify({ role: 'VENDOR', id: b.astrologer._id, type: 'booking', title: 'Session ended', body: `${b.bookingId} ended by ${who}${b.endReason ? `: ${b.endReason}` : ''}`, hi: { title: 'सेशन समाप्त', body: `${b.bookingId} समाप्त हुआ, समाप्त करने वाले: ${whoHi}${b.endReason ? ` (${b.endReason})` : ''}` }, link: '/vendor/consultations' });
  await notify({ role: 'ADMIN', type: 'session', title: 'Session ended', body: `${b.bookingId}: ${b.customer.name} with ${b.astrologer.name}, ended by ${who}${b.endReason ? ` (${b.endReason})` : ''}`, link: '/admin/astrology/consultations' });

  // automatic e-mails: the customer gets the bill, the astrologer gets the earning statement, each with the admin's message
  const commission = Math.round(earnBase * commissionPct) / 100;
  const earning = Math.round((earnBase - commission) * 100) / 100;
  const vars = { name: b.customer.name, astrologer: b.astrologer.name, customer: b.customer.name, code: b.bookingId, amount: paidText(b), minutes: b.durationMinutes, mode: b.mode, invoice: invoiceNo, earning: money(earning), commission: money(commission) };
  const pdf = await consultationPdf({ business: pricing.business, booking: b, customerName: b.customer.name, astrologerName: b.astrologer.name, invoiceNo }).catch((e) => { console.error('pdf failed:', e.message); return null; });
  const tu = pricing.messages.sessionUser;
  const photo = await astrologerPhoto(b.astrologer.imageUrl); // the mail shows the astrologer the person consulted
  if (tu.enabled) {
    const message = fill(tu.body, vars);
    const title = fill(tu.subject, vars);
    const hi = async () => { const words = await inHindi([tu.subject, tu.body]); return words && { title: fill(words[0], vars), body: fill(words[1], vars).slice(0, 300) }; };
    notify({ role: 'USER', id: b.customer._id, type: 'message', title, body: message.slice(0, 300), hi, // not waited for: the admin's words may have to be translated first
      link: '/user/astrology/sessions' });
    sendMail({ imageUrl: tu.imageUrl, to: b.customer.email, subject: title, html: messageMail({ business: pricing.business, title, message, astrologerPhoto: Boolean(photo), extraHtml: consultationBill({ business: pricing.business, booking: b, customerName: b.customer.name, astrologerName: b.astrologer.name, invoiceNo, final: true, bare: true }) }), attachments: [...(photo ? [photo] : []), ...(pdf ? [{ filename: `${invoiceNo}.pdf`, content: pdf }] : [])] });
  }
  const ta = pricing.messages.sessionAstrologer;
  if (ta.enabled) {
    const message = fill(ta.body, vars);
    const title = fill(ta.subject, vars);
    const statement = earningStatement({ rows: [['Booking', b.bookingId], ['Customer', b.customer.name], ['Duration', `${b.durationMinutes} min`], ['Consultation value (before GST)', money(earnBase)], [`Platform commission (${commissionPct}%)`, `− ${money(commission)}`]], total: money(earning) });
    sendMail({ imageUrl: ta.imageUrl, to: b.astrologer.email, subject: title, html: messageMail({ business: pricing.business, title, message, extraHtml: statement }) });
  }
  return b;
};

let timer = null;
const sweep = async () => {
  try {
    const now = new Date();
    for (const b of await Booking.find({ status: 'accepted', phase: 'live', expiresAt: { $lte: now } }).select('_id').limit(50).lean()) await expireSession(b).catch((e) => console.error('expire failed:', e.message));
    for (const b of await Booking.find({ status: 'accepted', phase: 'expired', graceUntil: { $lte: now } }).select('_id').limit(50).lean()) {
      await finishSession({ bookingId: b._id, endedBy: 'system', reason: 'Time over, not continued' }).catch((e) => console.error('auto-finish failed:', e.message));
    }
  } catch (e) {
    console.error('session sweep failed:', e.message);
  }
};

/** One server-side timer for every session: no client ever has to ask "is it over yet". */
export const startSessionSweeper = () => {
  if (timer) return;
  timer = setInterval(sweep, SWEEP_MS);
  timer.unref();
  sweep();
};
