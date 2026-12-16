import mongoose from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { Booking } from '../astrology/admin/models/booking.model.js';
import { Message } from './message.model.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One row per conversation: who talked, how many messages, the last one. */
export const listChats = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  let match = {};
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const ids = await Booking.find({ bookingId: new RegExp(escapeRegex(search), 'i') }).select('_id').lean();
    match = { booking: { $in: ids.map((b) => b._id) } };
  }
  const groups = await Message.aggregate([
    { $match: match },
    { $sort: { createdAt: 1 } },
    { $group: { _id: '$booking', messages: { $sum: 1 }, lastText: { $last: '$text' }, lastAt: { $last: '$createdAt' }, firstAt: { $first: '$createdAt' } } },
    { $sort: { lastAt: -1 } },
    { $facet: { rows: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'n' }] } },
  ]);
  const rows = groups[0].rows;
  const total = groups[0].total[0]?.n || 0;
  const bookings = await Booking.find({ _id: { $in: rows.map((r) => r._id) } }).populate('customer', 'name phone').populate('astrologer', 'name').lean();
  const by = Object.fromEntries(bookings.map((b) => [String(b._id), b]));
  const items = rows.map((r) => {
    const b = by[String(r._id)];
    return { _id: r._id, bookingId: b?.bookingId, status: b?.status, customer: b?.customer, astrologer: b?.astrologer, messages: r.messages, lastText: r.lastText, lastAt: r.lastAt, firstAt: r.firstAt };
  });
  sendResponse(res, 200, 'OK', { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

/** The full transcript of one conversation. */
export const getChat = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.bookingId)) throw new ApiError(404, 'Chat not found');
  const b = await Booking.findById(req.params.bookingId).populate('customer', 'name phone').populate('astrologer', 'name').lean();
  if (!b) throw new ApiError(404, 'Chat not found');
  const messages = await Message.find({ booking: b._id }).sort({ createdAt: 1 }).limit(2000).lean();
  sendResponse(res, 200, 'OK', { booking: { _id: b._id, bookingId: b.bookingId, status: b.status, mode: b.mode, scheduledAt: b.scheduledAt }, customer: b.customer, astrologer: b.astrologer, messages });
});
