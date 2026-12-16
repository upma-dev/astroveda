import crypto from 'crypto';
import { Zone, DeliveryPartner } from './delivery.models.js';
import { Order } from '../ecommerce/admin/models/order.model.js';
import { notify } from '../../core/notifications/notify.js';
import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
import { getPricing } from '../../core/pricing/pricing.service.js';

/** The last 6-digit number in an address. */
export const pincodeOf = (address) => String(address || '').match(/\b\d{6}\b/g)?.at(-1) || '';
export const newDeliveryCode = () => String(crypto.randomInt(1000, 10000));
/** A latitude / longitude pair, or null. */
export const pointOf = (lat, lng) => {
  const a = Number(lat), b = Number(lng);
  return lat != null && lng != null && lat !== '' && lng !== '' && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null;
};
/** Is the point inside the polygon? (counts how many sides a line from the point crosses) */
export const inside = ([y, x], corners) => corners.reduce((hit, [y1, x1], i) => {
  const [y2, x2] = corners[(i + corners.length - 1) % corners.length];
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !hit : hit;
}, false);

/**
 * The zone of a delivery address. A marked location is matched against the drawn boundaries; zones without a boundary,
 * and addresses without a location, are matched by pincode.
 */
export const zoneFor = async ({ pincode, lat, lng } = {}) => {
  const point = pointOf(lat, lng);
  const zones = await Zone.find({ active: true }).sort({ createdAt: 1 }).lean();
  const drawn = (z) => z.boundary?.length >= 3;
  const byPoint = point && zones.find((z) => drawn(z) && inside(point, z.boundary));
  return byPoint || (pincode && zones.find((z) => z.pincodes.includes(pincode) && (!point || !drawn(z)))) || null;
};
const whereIs = (order) => ({ pincode: order.pincode || pincodeOf(order.address), lat: order.lat, lng: order.lng });
const OPEN = ['placed', 'confirmed', 'shipped'];

/** The active delivery boy of the zone who has the fewest deliveries in hand. */
const leastBusy = async (zoneId) => {
  const partners = await DeliveryPartner.find({ active: true, isOnline: true, zones: zoneId }).lean();
  if (!partners.length) return null;
  const load = await Order.aggregate([{ $match: { deliveryPartner: { $in: partners.map((p) => p._id) }, status: { $in: OPEN } } }, { $group: { _id: '$deliveryPartner', n: { $sum: 1 } } }]);
  const by = new Map(load.map((l) => [String(l._id), l.n]));
  return partners.sort((a, b) => (by.get(String(a._id)) || 0) - (by.get(String(b._id)) || 0))[0];
};

export const NEARBY_KM = 8;
const FRESH_MS = 10 * 60_000;
const km = ([a, b], [c, d]) => {
  const rad = (x) => (x * Math.PI) / 180;
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/**
 * Which of these orders a rider may take. With a fresh location: orders whose zone the rider is standing in, or whose
 * pickup is within NEARBY_KM. Without one (or when the order has no place on the map): the zones given by the admin.
 * Each returned order gets `awayKm` (to the pickup, else the drop) when it is known.
 */
export const ordersFor = async (rider, orders) => {
  if (!orders.length) return [];
  const here = rider.locatedAt && Date.now() - new Date(rider.locatedAt) < FRESH_MS ? pointOf(rider.lat, rider.lng) : null;
  const [zones, sellers, pricing] = await Promise.all([
    Zone.find({ active: true }).lean(),
    Astrologer.find({ _id: { $in: orders.map((o) => o.vendorId).filter(Boolean) } }).select('lat lng').lean(),
    getPricing(),
  ]);
  const zoneById = new Map(zones.map((z) => [String(z._id), z]));
  const sellerAt = new Map(sellers.map((s) => [String(s._id), pointOf(s.lat, s.lng)]));
  const own = (rider.zones || []).map((z) => String(z._id || z));
  const store = pointOf(pricing.shop.storeLat, pricing.shop.storeLng);

  return orders.flatMap((o) => {
    const zone = zoneById.get(String(o.zone));
    const assigned = zone ? own.includes(String(zone._id)) : own.some((id) => zoneById.get(id)?.pincodes.includes(o.pincode));
    const drop = pointOf(o.lat, o.lng);
    const pickup = sellerAt.get(String(o.vendorId)) || store;
    if (!here || (!drop && !pickup)) return assigned ? [o] : [];
    const standingInZone = zone?.boundary?.length >= 3 && inside(here, zone.boundary);
    // the rider has to reach the pickup first; the drop is used only when no pickup place is marked
    const away = km(here, pickup || drop);
    if (!standingInZone && away > NEARBY_KM) return [];
    return [{ ...o, awayKm: Math.round(away * 10) / 10 }];
  });
};

/** A confirmed order with no rider yet is offered to every online rider who may take it; the first to accept gets it. */
export const requestDelivery = async (order) => {
  const { pincode } = whereIs(order);
  const zone = await zoneFor(whereIs(order));
  const set = { pincode, ...(zone ? { zone: zone._id, zoneName: zone.name } : {}) };
  await Order.updateOne({ _id: order._id }, { $set: set });
  const offer = { ...(order.toObject ? order.toObject() : order), ...set };
  const riders = await DeliveryPartner.find({ active: true, isOnline: true }).lean();
  let told = 0;
  for (const rider of riders) {
    if (!(await ordersFor(rider, [offer])).length) continue;
    await notify({ role: 'DELIVERY', id: rider._id, type: 'delivery', title: 'New delivery request 🛵', body: `${order.orderId} · ${zone?.name || pincode} · ₹${order.total}. Open to accept.`, link: '/delivery' });
    told += 1;
  }
  return told;
};

/** Gives an order to a delivery boy (a chosen one, or the zone's least busy). Returns who got it, or null. */
export const assignDelivery = async (order, partnerId) => {
  const { pincode } = whereIs(order);
  const zone = await zoneFor(whereIs(order));
  const partner = partnerId ? await DeliveryPartner.findOne({ _id: partnerId, active: true }).lean() : zone && (await leastBusy(zone._id));
  if (!partner) return null;
  const set = { deliveryPartner: partner._id, deliveryPartnerName: partner.name, pincode, zone: zone?._id || null, zoneName: zone?.name || '' };
  await Order.updateOne({ _id: order._id }, { $set: set });
  // orders placed before delivery codes existed get one now
  await Order.updateOne({ _id: order._id, deliveryCode: { $in: [null, ''] } }, { $set: { deliveryCode: newDeliveryCode() } });
  Object.assign(order, set);
  await notify({ role: 'DELIVERY', id: partner._id, type: 'delivery', title: 'New delivery for you 📦', body: `${order.orderId} · ${order.customerName} · ${pincode}`, link: '/delivery' });
  return partner;
};
