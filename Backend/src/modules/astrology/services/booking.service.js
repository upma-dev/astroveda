import { Booking } from '../admin/models/booking.model.js';
import { Astrologer } from '../admin/models/astrologer.model.js';
import { Customer } from '../admin/models/customer.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { creditWallet, debitWallet, logTransaction } from '../../../core/services/wallet.service.js';
import { getPricing, quoteConsultation, quoteService, round2, istToday } from '../../../core/pricing/pricing.service.js';
import { sendMail, astrologerPhoto } from '../../../core/mail/mail.service.js';
import { consultationBill, messageMail, fill, money, paidText } from '../../../core/mail/templates.js';
import { finishSession } from './session.service.js';
import { notify } from '../../../core/notifications/notify.js';
import { MODE_HI } from '../../../core/notifications/hindi.js';
import { perksFor } from '../../../core/services/entitlements.service.js';
import { vipAccess } from './vipServices.js';
import { emitTo } from '../../../realtime/socket.js';

export const MODES = ['chat', 'audio', 'video'];

/** A session booked for the next few minutes is an "instant" request: the astrologer is rung, and accepting starts the call. */
export const INSTANT_WINDOW_MS = 10 * 60 * 1000;
/** An instant request the astrologer does not answer within this time is cancelled and refunded. */
export const INSTANT_REPLY_MS = 3 * 60 * 1000;

/** Which of these astrologers are in a live consultation right now (so a new instant request would have to wait). */
export const busyAstrologerIds = async (ids) => {
  if (!ids.length) return new Set();
  const live = await Booking.distinct('astrologer', { astrologer: { $in: ids }, status: 'accepted', phase: 'live', expiresAt: { $gt: new Date() } });
  return new Set(live.map(String));
};

export const isInstant = (booking) => new Date(booking.scheduledAt).getTime() - Date.now() <= INSTANT_WINDOW_MS;

/** A new user's first chat is free: nothing paid or booked before, and the admin has the offer switched on. */
export const freeChatOffer = async (customerId) => {
  const { freeChat } = await getPricing();
  const over = freeChat.until && istToday() > freeChat.until;
  if (!freeChat.enabled || over) return { available: false, minutes: freeChat.minutes, until: freeChat.until };
  const c = await Customer.findById(customerId).select('freeChatUsed').lean();
  if (!c || c.freeChatUsed) return { available: false, minutes: freeChat.minutes, until: freeChat.until };
  const before = await Booking.countDocuments({ customer: customerId, status: { $ne: 'cancelled' } });
  return { available: before === 0, minutes: freeChat.minutes, until: freeChat.until };
};

export const createBooking = async ({ customerId, astrologerId, mode, scheduledAt, durationMinutes, serviceName }) => {
  if (!MODES.includes(mode)) throw new ApiError(400, 'mode must be chat, audio or video');
  const pricing = await getPricing();
  if (!pricing.consultation[mode].enabled) throw new ApiError(400, `${mode[0].toUpperCase()}${mode.slice(1)} consultation is not available right now`);
  if (serviceName && (await vipAccess(customerId)).isLocked(serviceName)) throw new ApiError(403, 'This is a VIP service. Please purchase a membership plan to book it.');
  const when = new Date(scheduledAt);
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) throw new ApiError(400, 'Choose a time slot in the future');
  // first chat free: the time is fixed by the admin, the user pays nothing, the platform pays the astrologer's share
  let free = false;
  if (!serviceName && mode === 'chat' && (await freeChatOffer(customerId)).available) {
    const taken = await Customer.findOneAndUpdate({ _id: customerId, freeChatUsed: { $ne: true } }, { $set: { freeChatUsed: true } });
    free = Boolean(taken); // atomic: two taps at once cannot both get it
  }
  const minutes = serviceName ? pricing.service.minutes : free ? pricing.freeChat.minutes : Math.floor(Number(durationMinutes));
  const min = Math.max(1, pricing.consultation[mode].minMinutes);
  if (!serviceName && !free && !(minutes >= min && minutes <= 120)) throw new ApiError(400, `Duration must be between ${min} and 120 minutes`);

  const giveBack = () => (free ? Customer.updateOne({ _id: customerId }, { $set: { freeChatUsed: false } }) : null);
  const astrologer = await Astrologer.findOne({ _id: astrologerId, status: 'approved', accountType: { $ne: 'vendor' } });
  if (!astrologer) { await giveBack(); throw new ApiError(404, 'Astrologer not available'); }
  // a request for right now needs an astrologer who is online and free; later slots can always be booked
  if (when.getTime() - Date.now() <= INSTANT_WINDOW_MS) {
    if (!astrologer.isOnline) { await giveBack(); throw new ApiError(409, `${astrologer.name} is offline right now. Please try another astrologer, or schedule a time for later.`); }
    // "Online" is the astrologer's own switch: it stays on, app open or closed, until they switch it off. Switched off, new requests stop here.
    if ((await busyAstrologerIds([astrologer._id])).size) { await giveBack(); throw new ApiError(409, `${astrologer.name} is busy in another consultation right now. Please try another astrologer, or schedule a time for later.`); }
  }
  let quote;
  let service = null;
  if (serviceName) {
    // the charge always comes from the astrologer's saved price, never from the request
    const own = astrologer.servicesOffered.includes(serviceName) && astrologer.servicePrices.find((p) => p.name === serviceName && p.price > 0);
    if (!own) throw new ApiError(400, 'This service is not available from this astrologer');
    const q = quoteService(pricing, own.price);
    service = { serviceName: own.name, servicePrice: q.charge, platformFee: q.platformFee };
    quote = { ...q, rate: 0, gstInclusive: false, discountNet: 0 };
  } else {
    const perks = await perksFor('user', customerId);
    quote = quoteConsultation(pricing, astrologer, mode, minutes, perks.consultation_discount);
  }
  if (free) {
    const full = quoteConsultation(pricing, astrologer, mode, minutes, 0);
    quote = { ...quote, total: 0, net: 0, gst: 0, discountNet: round2(full.net + full.discountNet) }; // the astrologer still earns on the full price
  }
  const amount = quote.total;

  const customer = await Customer.findById(customerId);
  if (amount > 0) await debitWallet(customerId, amount);
  try {
    const booking = await Booking.create({
      ...service, customer: customerId, astrologer: astrologerId, mode, scheduledAt: when, durationMinutes: minutes, amount, paid: true,
      freeChat: free, ratePerMin: quote.rate, baseAmount: quote.net, gst: quote.gst, gstPercent: quote.gstPercent, gstInclusive: quote.gstInclusive, discountNet: quote.discountNet,
    });
    await Customer.updateOne({ _id: customerId }, { $inc: { bookingsCount: 1 } });
    if (isInstant(booking)) {
      emitTo('VENDOR', astrologerId, 'booking:request', { bookingId: booking._id, code: booking.bookingId, mode, minutes, amount, customerName: customer.name });
    }
    await notify({ role: 'VENDOR', id: astrologerId, type: 'booking', title: 'New consultation request', body: `${customer.name} booked ${service ? `${service.serviceName} (your charge ${money(service.servicePrice)}) by ${mode}` : `a ${mode} session`} (${minutes} min)`, hi: { title: 'नया परामर्श अनुरोध', body: `${customer.name} ने ${service ? `${service.serviceName} (आपका शुल्क ${money(service.servicePrice)}), ${MODE_HI[mode] || mode} से,` : `${MODE_HI[mode] || mode} सेशन`} बुक किया है (${minutes} मिनट)` }, ring: true, link: '/vendor/consultations' });
    await notify({ role: 'ADMIN', type: 'booking', title: 'New booking', body: `${booking.bookingId}: ${customer.name} → ${astrologer.name}, ${mode} ${minutes} min, ${money(amount)}`, link: '/admin/astrology/consultations' });
    if (amount > 0) {
      await logTransaction({ module: 'astrology', customer: customerId, customerName: customer.name, type: 'consultation', method: 'wallet', amount, status: 'success', reference: booking.bookingId });
    }
    // One mail per booking. A request for right now gets no mail here: it is either accepted (the bill comes at the end) or refunded.
    // Only a booking for a later time is confirmed by mail now, since that mail is the person's proof of the time they chose.
    // The admin writes its text and switches it on or off in Messages & Bills.
    const tpl = pricing.messages.bookingScheduledUser;
    if (!isInstant(booking) && tpl.enabled) {
      const vars = { name: customer.name, astrologer: astrologer.name, code: booking.bookingId, amount: paidText(booking), minutes: booking.durationMinutes, mode: booking.mode, when: when.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) };
      astrologerPhoto(astrologer.imageUrl).then((photo) => {
        const title = fill(tpl.subject, vars);
        sendMail({ imageUrl: tpl.imageUrl, to: customer.email, subject: title, html: messageMail({ business: pricing.business, title, message: fill(tpl.body, vars), astrologerPhoto: Boolean(photo), extraHtml: consultationBill({ business: pricing.business, booking, customerName: customer.name, astrologerName: astrologer.name, bare: true }) }), attachments: photo ? [photo] : undefined });
      });
    }
    return booking;
  } catch (e) {
    if (amount > 0) await creditWallet(customerId, amount); // never keep money for a failed booking
    await giveBack();
    throw e;
  }
};

/** Cancels a booking in one of `fromStatuses` (atomic) and refunds the wallet. `filter` scopes ownership. */
export const cancelBooking = async (bookingId, filter, fromStatuses = ['pending', 'accepted'], reason = '') => {
  const booking = await Booking.findOneAndUpdate({ _id: bookingId, ...filter, status: { $in: fromStatuses } }, { $set: { status: 'cancelled', cancelReason: String(reason || '').slice(0, 200) } }, { new: true }).populate('customer', 'name').populate('astrologer', 'name');
  if (!booking) throw new ApiError(409, 'Booking not found or cannot be cancelled now');
  if (booking.freeChat) await Customer.updateOne({ _id: booking.customer._id }, { $set: { freeChatUsed: false } }); // a cancelled or declined free chat can be tried again
  if (booking.paid && booking.amount > 0) {
    await creditWallet(booking.customer._id, booking.amount);
    await logTransaction({ module: 'astrology', customer: booking.customer._id, customerName: booking.customer.name, type: 'refund', method: 'wallet', amount: booking.amount, status: 'refunded', reference: booking.bookingId });
  }
  await notify({ role: 'ADMIN', type: 'booking', title: filter.customer ? 'Booking cancelled by user' : 'Booking declined by astrologer', body: `${booking.bookingId}: ${booking.customer.name} / ${booking.astrologer.name}${booking.cancelReason ? ` · Reason: ${booking.cancelReason}` : ''}${booking.amount > 0 ? ` · ${money(booking.amount)} refunded` : ''}`, link: '/admin/astrology/consultations' });
  // tell the other side: a user cancelling informs the astrologer, an astrologer rejecting informs the user
  if (filter.customer) await notify({ role: 'VENDOR', id: booking.astrologer._id, type: 'booking', title: 'Booking cancelled', body: `${booking.customer.name} cancelled ${booking.bookingId}${booking.cancelReason ? ` (${booking.cancelReason})` : ''}`, hi: { title: 'बुकिंग रद्द हुई', body: `${booking.customer.name} ने ${booking.bookingId} रद्द कर दी${booking.cancelReason ? ` (${booking.cancelReason})` : ''}` }, link: '/vendor/consultations' });
  else emitTo('USER', booking.customer._id, 'booking:cancelled', { bookingId: booking._id, reason: reason || 'declined' });
  if (!filter.customer) await notify({ role: 'USER', id: booking.customer._id, type: 'booking', title: reason === 'no_reply' ? 'Astrologer did not reply' : reason === 'Cancelled by admin' ? 'Booking cancelled' : 'Booking declined', body: reason === 'no_reply' ? `${booking.astrologer.name} did not reply to ${booking.bookingId} in time. Amount refunded to your wallet. Please try another astrologer.` : reason === 'Cancelled by admin' ? `Your booking ${booking.bookingId} was cancelled by us. ₹${booking.amount} was added back to your wallet.` : `Your request ${booking.bookingId} was declined. Amount refunded to your wallet.`, hi: reason === 'no_reply' ? { title: 'ज्योतिषी ने जवाब नहीं दिया', body: `${booking.astrologer.name} ने ${booking.bookingId} का समय पर जवाब नहीं दिया। राशि आपके वॉलेट में लौटा दी गई है। कृपया किसी और ज्योतिषी से संपर्क करें।` } : reason === 'Cancelled by admin' ? { title: 'बुकिंग रद्द हुई', body: `आपकी बुकिंग ${booking.bookingId} हमारी ओर से रद्द की गई है। ₹${booking.amount} आपके वॉलेट में लौटा दिए गए हैं।` } : { title: 'बुकिंग स्वीकार नहीं हुई', body: `आपका अनुरोध ${booking.bookingId} स्वीकार नहीं हुआ। राशि आपके वॉलेट में लौटा दी गई है।` }, link: '/user/astrology/sessions' });
  return booking;
};

export const completeBooking = (bookingId, astrologer) => finishSession({ bookingId, filter: { astrologer: astrologer._id }, endedBy: 'astrologer' });

export const reviewBooking = async (bookingId, customerId, rating, review) => {
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) throw new ApiError(400, 'Rating must be 1 to 5');
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, customer: customerId, status: 'completed', rating: null },
    { $set: { rating: r, review: String(review || '').slice(0, 500) } },
    { new: true }
  );
  if (!booking) throw new ApiError(409, 'Only completed, un-reviewed bookings can be rated');
  const [agg] = await Booking.aggregate([{ $match: { astrologer: booking.astrologer, rating: { $ne: null } } }, { $group: { _id: null, avg: { $avg: '$rating' } } }]);
  if (agg) await Astrologer.updateOne({ _id: booking.astrologer }, { $set: { rating: Math.round(agg.avg * 10) / 10 } });
  await notify({ role: 'ADMIN', type: 'review', title: `New ${r}★ review`, body: `${booking.bookingId}: ${String(review || '').slice(0, 100)}`, link: '/admin/astrology/consultations' });
  await notify({ role: 'VENDOR', id: booking.astrologer, type: 'review', title: `New ${r}★ review`, hi: { title: `नई ${r}★ समीक्षा` }, body: String(review || '').slice(0, 100), link: '/vendor/consultations' });
  return booking;
};

let requestTimer = null;
/** Cancels (and refunds) instant requests the astrologer has not answered in time, and tells the user so they can try someone else. */
export const startRequestTimeout = () => {
  if (requestTimer) return;
  requestTimer = setInterval(async () => {
    try {
      const old = await Booking.find({
        status: 'pending', createdAt: { $lte: new Date(Date.now() - INSTANT_REPLY_MS) },
        $expr: { $lte: [{ $subtract: ['$scheduledAt', '$createdAt'] }, INSTANT_WINDOW_MS] },
      }).select('_id').limit(50).lean();
      for (const b of old) await cancelBooking(b._id, {}, ['pending'], 'no_reply').catch((e) => console.error('request timeout failed:', e.message));
    } catch (e) { console.error('request sweep failed:', e.message); }
  }, 20_000);
  requestTimer.unref();
};
