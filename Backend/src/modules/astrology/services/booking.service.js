import { Booking } from '../admin/models/booking.model.js';
import { Astrologer } from '../admin/models/astrologer.model.js';
import { Customer } from '../admin/models/customer.model.js';
import { ApiError } from '../../../utils/ApiError.js';
import { creditWallet, debitWallet, logTransaction } from '../../../core/services/wallet.service.js';
import { getPricing, quoteConsultation, quoteService, round2, istToday } from '../../../core/pricing/pricing.service.js';
import { sendMail } from '../../../core/mail/mail.service.js';
import { consultationBill, money } from '../../../core/mail/templates.js';
import { finishSession } from './session.service.js';
import { notify } from '../../../core/notifications/notify.js';
import { perksFor } from '../../../core/services/entitlements.service.js';
import { emitTo } from '../../../realtime/socket.js';

export const MODES = ['chat', 'audio', 'video'];

/** A session booked for the next few minutes is an "instant" request: the astrologer is rung, and accepting starts the call. */
export const INSTANT_WINDOW_MS = 10 * 60 * 1000;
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
    await notify({ role: 'VENDOR', id: astrologerId, type: 'booking', title: 'New consultation request', body: `${customer.name} booked ${service ? `${service.serviceName} (your charge ${money(service.servicePrice)}) by ${mode}` : `a ${mode} session`} (${minutes} min)`, link: '/vendor/consultations' });
    await notify({ role: 'ADMIN', type: 'booking', title: 'New booking', body: `${booking.bookingId}: ${customer.name} → ${astrologer.name}, ${mode} ${minutes} min, ${money(amount)}`, link: '/admin/astrology/consultations' });
    if (amount > 0) {
      await logTransaction({ module: 'astrology', customer: customerId, customerName: customer.name, type: 'consultation', method: 'wallet', amount, status: 'success', reference: booking.bookingId });
    }
    sendMail({ to: customer.email, subject: `Booking ${booking.bookingId} · ${money(amount)}`, html: consultationBill({ business: pricing.business, booking, customerName: customer.name, astrologerName: astrologer.name }) });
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
  if (filter.customer) await notify({ role: 'VENDOR', id: booking.astrologer._id, type: 'booking', title: 'Booking cancelled', body: `${booking.customer.name} cancelled ${booking.bookingId}${booking.cancelReason ? ` (${booking.cancelReason})` : ''}`, link: '/vendor/consultations' });
  else await notify({ role: 'USER', id: booking.customer._id, type: 'booking', title: 'Booking declined', body: `Your request ${booking.bookingId} was declined. Amount refunded to your wallet.`, link: '/user/astrology/sessions' });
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
  await notify({ role: 'VENDOR', id: booking.astrologer, type: 'review', title: `New ${r}★ review`, body: String(review || '').slice(0, 100), link: '/vendor/consultations' });
  return booking;
};
