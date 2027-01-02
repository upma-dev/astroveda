/**
 * Phone / desktop notifications through Firebase Cloud Messaging, so messages arrive when the app is closed too.
 * Switched off (silently) when no service account file is configured; a push problem never breaks anything else.
 */
import fs from 'fs';
import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const BACKEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// One device (token) can be signed in to several apps, but to one person in each.
export const PushToken = mongoose.model(
  'PushToken',
  new mongoose.Schema(
    {
      token: { type: String, required: true },
      role: { type: String, enum: ['ADMIN', 'USER', 'VENDOR', 'DELIVERY'], required: true },
      user: { type: mongoose.Schema.Types.ObjectId, required: true },
      base: { type: String, default: '' }, // partner links open in /astrologer or /vendor
    },
    { timestamps: true }
  ).index({ token: 1, role: 1 }, { unique: true }).index({ role: 1, user: 1 })
);

let loading = null;
const messaging = () => (loading ||= (async () => {
  const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!file || !fs.existsSync(path.resolve(BACKEND, file))) return null;
  const { initializeApp, cert } = await import('firebase-admin/app');
  const { getMessaging } = await import('firebase-admin/messaging');
  return getMessaging(initializeApp({ credential: cert(JSON.parse(fs.readFileSync(path.resolve(BACKEND, file), 'utf8'))) }, 'push'));
})().catch((e) => { console.error('push is off:', e.message); return null; }));

// mismatched-credential: the device was registered under another Firebase project; it registers again when the app is opened
const DEAD = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/mismatched-credential'];

/** At most this many letters and bytes: a Hindi letter takes three bytes, and Firebase refuses a message over 4 KB. */
const clip = (text, letters, bytes) => {
  let s = [...String(text || '')].slice(0, letters).join('');
  while (Buffer.byteLength(s) > bytes) s = [...s].slice(0, -Math.ceil((Buffer.byteLength(s) - bytes) / 4)).join('');
  return s;
};

/** Sends stored notification records to their recipients' devices. Fire and forget. */
export const pushNotifications = async (notifications) => {
  try {
    const fcm = await messaging();
    if (!fcm) return;
    for (const n of notifications) {
      const who = { role: n.recipientRole };
      if (n.recipientId) who.user = n.recipientId;
      const devices = await PushToken.find(who).select('token base').limit(500).lean();
      if (!devices.length) continue;
      // a call or a new booking request rings again and again on the phone; a call that is over stops that ring
      const call = n.type === 'incoming_call';
      const ring = call || n.ring === true;
      const open = ring || (n.type === 'new_order' && n.recipientRole === 'VENDOR'); // the partner app rings and opens by itself
      const ttl = call ? 45 : n.stay ? 4 * 3600 : 86400; // seconds; a call or a daily message that arrives late is no use
      const messages = devices.map((d) => ({
        token: d.token,
        data: { title: clip(n.title, 120, 360), body: clip(n.body, 500, 1200), link: n.link ? n.link.replace(/^\/vendor(?=\/|$)/, d.base || '/vendor') : d.base || `/${n.recipientRole.toLowerCase()}`, image: n.imageUrl?.startsWith('https://') ? n.imageUrl : '', tag: String(n._id), urgent: ring || n.type === 'new_order' || (n.type === 'booking' && n.recipientRole === 'VENDOR') ? '1' : '', ring: ring ? '1' : '', open: open ? '1' : '', stay: n.stay ? '1' : '', silent: n.tune === 'none' ? '1' : '', stopRing: n.type === 'call' ? '1' : '', area: d.base || `/${n.recipientRole.toLowerCase()}`, message: clip(n.body, 500, 1200), channelId: ring ? 'calls' : ['bhakti', 'bell', 'flute'].includes(n.tune) ? n.tune : n.tune === 'none' ? 'quiet' : 'default' }, // message, channelId: read by the Android apps
        android: { priority: 'high', ttl: ttl * 1000 },
        webpush: { headers: { Urgency: 'high', TTL: String(ttl) } },
      }));
      const res = await fcm.sendEach(messages);
      const dead = res.responses.flatMap((r, i) => (!r.success && DEAD.includes(r.error?.code) ? [devices[i].token] : []));
      if (dead.length) await PushToken.deleteMany({ token: { $in: dead } });
    }
  } catch (e) {
    console.error('push failed:', e.message);
  }
};

const readToken = (req) => {
  const token = req.body?.token;
  if (typeof token !== 'string' || token.length < 20 || token.length > 4096) throw new ApiError(400, 'Invalid device token');
  return token;
};
const owner = (req) => (req.user.role === 'ADMIN' ? null : req.user.sub);

/** Mounted once per role; the role and person come from the login token. */
export const pushRoutes = express.Router();
pushRoutes.post('/', asyncHandler(async (req, res) => {
  const base = req.user.role === 'VENDOR' && req.body?.base === '/astrologer' ? '/astrologer' : req.user.role === 'VENDOR' ? '/vendor' : '';
  await PushToken.findOneAndUpdate({ token: readToken(req), role: req.user.role }, { $set: { user: req.user.sub, base } }, { upsert: true });
  sendResponse(res, 200, 'Notifications are on', {});
}));
pushRoutes.delete('/', asyncHandler(async (req, res) => {
  await PushToken.deleteOne({ token: readToken(req), role: req.user.role, user: req.user.sub });
  sendResponse(res, 200, 'Notifications are off', {});
}));
