import express from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { makeCrud, mountCrud } from '../../utils/crud.js';
import { notify } from '../../core/notifications/notify.js';
import { Order } from '../ecommerce/admin/models/order.model.js';
import { CourierPartner } from './delivery.models.js';

const couriers = makeCrud(CourierPartner, { search: ['name', 'phone'], filters: ['active'] });
// the tracking link is shown to customers, so only web links are accepted
const webLinkOnly = (run) => asyncHandler(async (req, res, next) => {
  const link = String(req.body?.trackingUrl || '').trim();
  if (link && !/^https?:\/\//i.test(link)) throw new ApiError(400, 'The tracking link must start with http:// or https://');
  return run(req, res, next);
});
couriers.create = webLinkOnly(couriers.create);
couriers.update = webLinkOnly(couriers.update);

export const courierAdmin = express.Router();
mountCrud(courierAdmin, '/couriers', couriers);
// what the customer sees on the tracking page: expected date, a short note, "out for delivery"
courierAdmin.post('/orders/:id/tracking', asyncHandler(async (req, res) => {
  const order = mongoose.isValidObjectId(req.params.id) && (await Order.findById(req.params.id));
  if (!order) throw new ApiError(404, 'Order not found');
  if (!['placed', 'confirmed', 'shipped'].includes(order.status)) throw new ApiError(409, 'This order is already finished');
  const set = {};
  const b = req.body || {};
  if (b.outForDelivery) {
    if (order.status !== 'shipped') throw new ApiError(409, 'The courier has to pick it up first');
    set.outForDeliveryAt = new Date();
  }
  if (typeof b.expectedDate === 'string') {
    const d = b.expectedDate;
    const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10); // India
    if (d && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)) || d < today)) throw new ApiError(400, 'Choose today or a later date');
    set.expectedDate = d;
  }
  if (typeof b.trackingNote === 'string') set.trackingNote = b.trackingNote.trim().slice(0, 200);
  await Order.updateOne({ _id: order._id }, { $set: set });
  const dateIn = (locale) => new Date(set.expectedDate).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const when = set.expectedDate ? `Expected by ${dateIn('en-IN')}.` : '';
  const whenHi = set.expectedDate ? `${dateIn('hi-IN')} तक पहुँचने की उम्मीद है।` : '';
  const body = set.outForDeliveryAt ? 'Your order is out for delivery.' : [when, set.trackingNote].filter(Boolean).join(' ');
  const bodyHi = set.outForDeliveryAt ? 'आपका ऑर्डर डिलीवरी के लिए निकल चुका है।' : [whenHi, set.trackingNote].filter(Boolean).join(' ');
  if (order.customer && body) await notify({ role: 'USER', id: order.customer, type: 'order', title: `Order ${order.orderId}`, body, hi: { title: `ऑर्डर ${order.orderId}`, body: bodyHi }, link: `/user/shop/orders/${order._id}` });
  sendResponse(res, 200, 'Tracking updated', {});
}));

// hand an order to a third-party delivery company
courierAdmin.post('/orders/:id/courier', asyncHandler(async (req, res) => {
  const order = mongoose.isValidObjectId(req.params.id) && (await Order.findById(req.params.id));
  if (!order) throw new ApiError(404, 'Order not found');
  if (!['placed', 'confirmed', 'shipped'].includes(order.status)) throw new ApiError(409, 'This order is already finished');
  const courier = mongoose.isValidObjectId(req.body?.courierId) && (await CourierPartner.findOne({ _id: req.body.courierId, active: true }).lean());
  if (!courier) throw new ApiError(400, 'Choose a courier company');
  const awb = String(req.body?.awb || '').trim().slice(0, 60);
  const needsAwb = courier.trackingUrl.includes('{awb}') && !awb;
  const trackingUrl = needsAwb ? '' : courier.trackingUrl.replace('{awb}', encodeURIComponent(awb));
  await Order.updateOne({ _id: order._id }, { $set: { courier: courier.name, awb, trackingUrl, deliveryPartner: null, deliveryPartnerName: '' } });
  if (order.customer) await notify({ role: 'USER', id: order.customer, type: 'order', title: `Order ${order.orderId}`, body: `${courier.name} will deliver it.${awb ? ` Tracking no. ${awb}` : ''}`, hi: { title: `ऑर्डर ${order.orderId}`, body: `इसकी डिलीवरी ${courier.name} करेगा।${awb ? ` ट्रैकिंग नंबर ${awb}` : ''}` }, link: '/user/shop/orders' });
  sendResponse(res, 200, `Given to ${courier.name}`, {});
}));
