/** Razorpay Standard Checkout, server side: make an order, and check the signature of a finished payment. */
import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { config } from '../../config/env.js';
import { onEnvChange } from '../system/envSettings.js';
import { ApiError } from '../../utils/ApiError.js';

let client = null;
onEnvChange(() => { client = null; }); // the admin changed a key: build the client again

export const razorpayReady = () => Boolean(config.razorpay.keyId && config.razorpay.keySecret);
export const razorpayKeyId = () => config.razorpay.keyId;

const api = () => {
  if (!razorpayReady()) throw new ApiError(501, 'Online payment is not set up yet');
  return (client ||= new Razorpay({ key_id: config.razorpay.keyId, key_secret: config.razorpay.keySecret }));
};

/** Creates the order Razorpay's checkout window needs. `amountPaise` is in paise (100 paise = ₹1, minimum 100). */
export async function createRazorpayOrder({ amountPaise, receipt, notes = {} }) {
  if (!Number.isInteger(amountPaise) || amountPaise < 100) throw new ApiError(400, 'The amount must be at least ₹1');
  try {
    const order = await api().orders.create({ amount: amountPaise, currency: 'INR', receipt: String(receipt).slice(0, 40), notes });
    return { orderId: order.id, amount: order.amount, currency: order.currency };
  } catch (e) {
    if (e instanceof ApiError) throw e;
    const status = e?.statusCode;
    console.error('razorpay order failed:', status, e?.error?.description || e?.message, status === 401 ? '-> the Razorpay key id / secret in Admin > Global > Env keys are wrong or were regenerated' : '');
    // never 401 here: the app takes a 401 to mean "your login ended" and would sign the person out
    if (status === 401) throw new ApiError(502, 'Online payment is not working right now. Please try again later.');
    throw new ApiError(502, 'Could not start the payment. Please try again.');
  }
}

/** HMAC-SHA256(order_id + "|" + payment_id, key secret) must equal the signature the checkout window returned. */
export function signatureIsValid({ orderId, paymentId, signature }) {
  if (!razorpayReady() || !orderId || !paymentId || typeof signature !== 'string') return false;
  const expected = crypto.createHmac('sha256', config.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
