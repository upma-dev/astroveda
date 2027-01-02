/**
 * Live selfies of astrologers: one after every login, and one each time they go online or offline.
 * The photos are private (not under /uploads): only the admin can open them, and compares them with the profile photo.
 * There is no automatic face matching.
 */
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'url';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { makeCrud } from '../../utils/crud.js';
import { notify } from '../../core/notifications/notify.js';
import { broadcastPresence } from '../../realtime/socket.js';
import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
import { DeliveryPartner } from '../delivery/delivery.models.js';
import { savePrivate, sendPrivate, ownerTag } from '../../core/secure/privateFiles.js';

export const SELFIE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../private/selfies');
fs.mkdirSync(SELFIE_DIR, { recursive: true });
const PURPOSES = ['login', 'online', 'offline'];
const FRESH_MS = 5 * 60_000;

export const Selfie = mongoose.model(
  'Selfie',
  new mongoose.Schema(
    {
      astrologer: { type: mongoose.Schema.Types.ObjectId, ref: 'Astrologer', default: null, index: true },
      deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'DeliveryPartner', default: null, index: true }, // one of the two is set
      // whose face it is (the name column serves riders as well)
      astrologerName: { type: String, default: '' },
      purpose: { type: String, enum: PURPOSES, required: true },
      file: { type: String, required: true },
      status: { type: String, enum: ['submitted', 'approved', 'rejected'], default: 'submitted', index: true },
      usedAt: { type: Date, default: null }, // an online / offline selfie allows one switch only
    },
    { timestamps: true }
  )
);

/** Has this astrologer taken a selfie since this login? */
export const hasLoginSelfie = (user) => Selfie.exists({ astrologer: user.sub, purpose: 'login', createdAt: { $gte: new Date((user.iat || 0) * 1000) } });

/** Spends the selfie taken for this switch; throws when there is no fresh, unused one. */
export const useSwitchSelfie = async (astrologerId, selfieId, purpose) => {
  const ok = mongoose.isValidObjectId(selfieId) && (await Selfie.findOneAndUpdate(
    { _id: selfieId, astrologer: astrologerId, purpose, usedAt: null, status: { $ne: 'rejected' }, createdAt: { $gt: new Date(Date.now() - FRESH_MS) } },
    { $set: { usedAt: new Date() } }
  ));
  if (!ok) throw new ApiError(428, `Take a live selfie to go ${purpose}`);
};

/** Checks the camera photo and stores it privately; `owner` says whose it is. */
export const storeSelfie = async (req, owner) => {
  const purpose = req.body?.purpose;
  if (!PURPOSES.includes(purpose)) throw new ApiError(400, 'Unknown selfie purpose');
  const data = req.file?.buffer;
  // the app's camera always sends a JPEG; check the bytes, not the name the client gave
  if (!data || data.length < 3000 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new ApiError(400, 'A live camera selfie is required');
  const person = owner.astrologer ? await Astrologer.findById(owner.astrologer).select('phone').lean() : await DeliveryPartner.findById(owner.deliveryPartner).select('phone').lean();
  const file = await savePrivate(data, 'image/jpeg', ownerTag(person?.phone || ''));
  return Selfie.create({ ...owner, purpose, file });
};

/** Spends a rider's fresh selfie for going online. */
export const useRiderSelfie = async (riderId, selfieId) => {
  const ok = mongoose.isValidObjectId(selfieId) && (await Selfie.findOneAndUpdate(
    { _id: selfieId, deliveryPartner: riderId, purpose: 'online', usedAt: null, status: { $ne: 'rejected' }, createdAt: { $gt: new Date(Date.now() - FRESH_MS) } },
    { $set: { usedAt: new Date() } }
  ));
  if (!ok) throw new ApiError(428, 'Take a live selfie to go online');
};

// ---------- astrologer ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } }).single('file');
export const selfieLimiter = rateLimit({ windowMs: 10 * 60_000, max: 30, keyGenerator: (req) => req.user.sub, standardHeaders: true, legacyHeaders: false });

export const selfiePhoto = (req, res, next) => upload(req, res, (err) => next(err ? new ApiError(400, 'The photo could not be read. Please try again.') : undefined));
export const selfieRoutes = express.Router();
selfieRoutes.post('/', selfieLimiter, selfiePhoto, asyncHandler(async (req, res) => {
  const me = await Astrologer.findById(req.user.sub).select('name');
  if (!me) throw new ApiError(401, 'Account not found');
  const doc = await storeSelfie(req, { astrologer: me._id, astrologerName: me.name });
  sendResponse(res, 201, 'Selfie saved', { _id: doc._id });
}));

// ---------- admin ----------
export const selfieCrud = makeCrud(Selfie, { search: ['astrologerName'], filters: ['status', 'purpose'], sort: { createdAt: -1 }, populate: [{ path: 'astrologer', select: 'name phone imageUrl' }, { path: 'deliveryPartner', select: 'name phone' }] });

export const selfieImage = asyncHandler(async (req, res) => {
  const s = mongoose.isValidObjectId(req.params.id) && (await Selfie.findById(req.params.id).select('file').lean());
  if (!s) throw new ApiError(404, 'Selfie not found');
  if (s.file.startsWith('enc:')) return sendPrivate(res, s.file);
  // selfies taken before encryption
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(path.join(SELFIE_DIR, path.basename(s.file)), (err) => err && !res.headersSent && res.status(404).end());
});

export const reviewSelfie = asyncHandler(async (req, res) => {
  const status = req.body?.status;
  if (!['approved', 'rejected'].includes(status)) throw new ApiError(400, 'Approve or reject');
  const s = await Selfie.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true });
  if (!s) throw new ApiError(404, 'Selfie not found');
  if (status === 'rejected' && s.deliveryPartner) {
    await DeliveryPartner.updateOne({ _id: s.deliveryPartner }, { $set: { isOnline: false } });
    await notify({ role: 'DELIVERY', id: s.deliveryPartner, type: 'selfie', title: 'Selfie not accepted', body: 'You are offline now. Go online again with a clear selfie.', link: '/delivery' });
  } else if (status === 'rejected') {
    await Astrologer.updateOne({ _id: s.astrologer }, { $set: { isOnline: false } });
    broadcastPresence(s.astrologer, false);
    await notify({ role: 'VENDOR', id: s.astrologer, type: 'selfie', title: 'Selfie not accepted', body: 'You have been set offline. Go online again with a clear selfie of yourself.', hi: { title: 'सेल्फ़ी स्वीकार नहीं हुई', body: 'आपको ऑफ़लाइन कर दिया गया है। अपनी साफ़ सेल्फ़ी के साथ फिर से ऑनलाइन आएँ।' }, link: '/vendor' });
  }
  sendResponse(res, 200, status === 'approved' ? 'Approved' : 'Rejected', s);
});
