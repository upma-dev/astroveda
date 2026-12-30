/**
 * Admin > Global > App control: close a whole app or one feature. Checked here on the server, so a closed thing cannot be
 * used by an old or modified app either. The admin panel is never closed.
 */
import jwt from 'jsonwebtoken';
import { config } from '../../config/env.js';
import { Setting } from './setting.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';

export const CONTROL_KEY = 'app.control';
const SWITCHES = ['userApp', 'astrologerApp', 'vendorApp', 'shop', 'onlinePayment', 'liveVideo', 'signup', 'userPlans', 'astrologerPlans'];

let cache = { at: 0, value: null };
/** Every switch, on unless the admin turned it off. Read at most every 10 seconds. */
export const readControl = async () => {
  if (cache.value && Date.now() - cache.at < 10_000) return cache.value;
  const saved = (await Setting.findOne({ key: CONTROL_KEY }).lean())?.value || {};
  const value = Object.fromEntries(SWITCHES.map((k) => [k, saved[k] !== false]));
  value.message = String(saved.message || '').slice(0, 200);
  cache = { at: Date.now(), value };
  return value;
};

const whoIs = (req) => {
  try { return jwt.verify(String(req.headers.authorization || '').replace(/^Bearer /, ''), config.jwtAccessSecret); } catch { return null; }
};

/** Mounted on /api/v1 ahead of the routes. */
export const appGate = async (req, res, next) => {
  try {
    const on = await readControl();
    const path = req.path.replace(/^\/v1/, '');
    const write = req.method !== 'GET';
    const closed = () => res.status(503).json({ success: false, message: on.message || 'This is switched off for now. Please try again later.' });

    if (path.startsWith('/user')) {
      if (!on.userApp) return closed();
      if (!on.shop && /^\/user\/(shop|orders|coupons|serviceable)\b/.test(path) && write) return closed();
      if (!on.liveVideo && path.startsWith('/user/live')) return closed();
      if (!on.userPlans && write && path.startsWith('/user/subscriptions')) return closed();
      // money coming in from outside; wallet money already there can still be used
      if (!on.onlinePayment && write && (path.startsWith('/user/wallet/topup') || path.startsWith('/user/wallet/razorpay/order') || path.startsWith('/user/orders/razorpay/order') || (path === '/user/orders' && req.body?.paymentMethod === 'online'))) return closed();
    }
    if (path.startsWith('/vendor')) {
      if (!on.liveVideo && path.startsWith('/vendor/live')) return closed();
      if (!on.astrologerPlans && write && path.startsWith('/vendor/subscriptions')) return closed();
      if (!on.astrologerApp || !on.vendorApp) {
        const id = whoIs(req)?.sub;
        const account = id ? await Astrologer.findById(id).select('accountType').lean() : null;
        if (account && !(account.accountType === 'vendor' ? on.vendorApp : on.astrologerApp)) return closed();
      }
    }
    if (path.startsWith('/auth/otp') || path.startsWith('/auth/partner')) {
      const { role, intent, accountType } = req.body || {};
      if (!on.signup && (intent === 'signup' || path.startsWith('/auth/partner'))) return closed();
      if (role === 'USER' && !on.userApp) return closed();
      if (role === 'VENDOR' && !(accountType === 'vendor' ? on.vendorApp : on.astrologerApp)) return closed();
    }
    return next();
  } catch (e) {
    return next(e);
  }
};
