/** Store support: a shopper writes (about an order or anything else), the admin answers from E-commerce > Support. */
import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiError } from '../../../utils/ApiError.js';
import { sendResponse } from '../../../utils/response.js';
import { makeCrud } from '../../../utils/crud.js';
import { notify } from '../../../core/notifications/notify.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import { Order } from '../admin/models/order.model.js';

export const SupportTicket = mongoose.model(
  'SupportTicket',
  new mongoose.Schema(
    {
      customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
      customerName: { type: String, default: '' },
      customerPhone: { type: String, default: '' },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
      orderId: { type: String, default: '' },
      orderName: { type: String, default: '' }, // what was bought, which the shopper recognises
      subject: { type: String, required: true, maxlength: 100 },
      messages: [{ _id: false, from: { type: String, enum: ['user', 'admin'] }, text: { type: String, maxlength: 1000 }, at: { type: Date, default: Date.now } }],
      // open: waiting for the store. answered: waiting for the shopper. closed: finished.
      status: { type: String, enum: ['open', 'answered', 'closed'], default: 'open', index: true },
    },
    { timestamps: true }
  )
);

const textOf = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const MAX_MESSAGES = 200;
const tellAdmin = (t, body) => notify({ role: 'ADMIN', type: 'support', title: `Support: ${t.subject}`, body: `${t.customerName}: ${body.slice(0, 120)}`, link: '/admin/ecommerce/support' });
const find = async (id, extra = {}) => {
  const t = mongoose.isValidObjectId(id) && (await SupportTicket.findOne({ _id: id, ...extra }));
  if (!t) throw new ApiError(404, 'Message not found');
  return t;
};

// ---------- shopper ----------
export const supportUser = express.Router();
const sending = rateLimit({ windowMs: 10 * 60_000, max: 20, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many messages. Please wait a few minutes.' } });

supportUser.get('/', asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await SupportTicket.find({ customer: req.user.sub }).sort({ updatedAt: -1 }).limit(50).lean())));

supportUser.post('/', sending, asyncHandler(async (req, res) => {
  const subject = textOf(req.body?.subject, 100);
  const text = textOf(req.body?.message, 1000);
  if (!subject || !text) throw new ApiError(400, 'Write a subject and your message');
  // only the shopper's own order can be attached
  const order = mongoose.isValidObjectId(req.body?.orderId) && (await Order.findOne({ _id: req.body.orderId, customer: req.user.sub }).select('orderId items.name').lean());
  const items = order?.items || [];
  const orderName = items.length ? `${items[0].name}${items.length > 1 ? ` +${items.length - 1} more` : ''}` : '';
  const me = await Customer.findById(req.user.sub).select('name phone').lean();
  const ticket = await SupportTicket.create({ customer: req.user.sub, customerName: me?.name || 'Customer', customerPhone: me?.phone || '', order: order?._id || null, orderId: order?.orderId || '', orderName, subject, messages: [{ from: 'user', text }] });
  await tellAdmin(ticket, text);
  sendResponse(res, 201, 'Message sent. We will reply soon.', ticket);
}));

supportUser.post('/:id/messages', sending, asyncHandler(async (req, res) => {
  const ticket = await find(req.params.id, { customer: req.user.sub });
  const text = textOf(req.body?.message, 1000);
  if (!text) throw new ApiError(400, 'Write your message');
  if (ticket.messages.length >= MAX_MESSAGES) throw new ApiError(409, 'This conversation is full. Please start a new one.');
  ticket.messages.push({ from: 'user', text });
  ticket.status = 'open';
  await ticket.save();
  await tellAdmin(ticket, text);
  sendResponse(res, 200, 'Sent', ticket);
}));

// ---------- admin ----------
const crud = makeCrud(SupportTicket, { search: ['subject', 'customerName', 'customerPhone', 'orderId'], filters: ['status'], sort: { updatedAt: -1 } });
export const supportAdmin = express.Router();
supportAdmin.get('/', crud.list);
supportAdmin.get('/:id', crud.get);

supportAdmin.post('/:id/reply', asyncHandler(async (req, res) => {
  const ticket = await find(req.params.id);
  const text = textOf(req.body?.message, 1000);
  if (!text) throw new ApiError(400, 'Write your reply');
  ticket.messages.push({ from: 'admin', text });
  ticket.status = 'answered';
  await ticket.save();
  await notify({ role: 'USER', id: ticket.customer, type: 'support', title: 'Reply from the store', hi: { title: 'स्टोर का जवाब' }, body: text.slice(0, 120), link: '/user/shop/support' });
  sendResponse(res, 200, 'Reply sent', ticket);
}));

supportAdmin.post('/:id/close', asyncHandler(async (req, res) => {
  const ticket = await find(req.params.id);
  ticket.status = 'closed';
  await ticket.save();
  sendResponse(res, 200, 'Closed', ticket);
}));
