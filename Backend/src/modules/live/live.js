/**
 * Live video: one astrologer broadcasts, signed-in users watch for free. Without any key it is WebRTC (about 10 viewers,
 * our server only passes the connection messages); with Agora keys set it becomes Agora streaming (many viewers).
 */
import express from 'express';
import mongoose from 'mongoose';
import agora from 'agora-token';
import { config } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { Astrologer } from '../astrology/admin/models/astrologer.model.js';
import { emitTo, onSocketEvent } from '../../realtime/socket.js';
import { iceServers } from '../calls/call.service.js';

const { RtcRole, RtcTokenBuilder } = agora;

const LiveSession = mongoose.model('LiveSession', new mongoose.Schema({
  astrologer: { type: mongoose.Schema.Types.ObjectId, ref: 'Astrologer', required: true, index: true },
  title: { type: String, default: '', maxlength: 80 },
  endedAt: { type: Date, default: null },
  lastSeen: { type: Date, default: Date.now }, // the astrologer's screen reports every 30 s; a closed tab drops off the list
}, { timestamps: true }));

const provider = () => (config.callProvider !== 'webrtc' && config.agoraAppId && config.agoraAppCertificate ? 'agora' : 'webrtc');
const running = () => ({ endedAt: null, lastSeen: { $gt: new Date(Date.now() - 90_000) } });
const ticket = (id, uid, role) => {
  const channel = `live_${id}`;
  const ttl = 4 * 60 * 60;
  return { appId: config.agoraAppId, channel, uid, token: RtcTokenBuilder.buildTokenWithUid(config.agoraAppId, config.agoraAppCertificate, channel, uid, role, ttl, ttl) };
};
/** What a screen needs to connect, whichever way the live is carried. */
const connect = (id, uid, role) => (provider() === 'agora' ? { provider: 'agora', agora: ticket(id, uid, role) } : { provider: 'webrtc', iceServers: iceServers() });
const astrologerOf = async (req) => {
  const a = await Astrologer.findOne({ _id: req.user.sub, status: 'approved', accountType: { $ne: 'vendor' } }).select('name').lean();
  if (!a) throw new ApiError(403, 'Only approved astrologers can go live');
  return a;
};

export const vendorLive = express.Router();
vendorLive.get('/', (_req, res) => sendResponse(res, 200, 'OK', { provider: provider() }));
vendorLive.post('/start', asyncHandler(async (req, res) => {
  const a = await astrologerOf(req);
  await LiveSession.updateMany({ astrologer: a._id, endedAt: null }, { endedAt: new Date() });
  const s = await LiveSession.create({ astrologer: a._id, title: String(req.body?.title || '').trim().slice(0, 80) });
  sendResponse(res, 201, 'You are live', { id: s._id, ...connect(s._id, 1, RtcRole.PUBLISHER) });
}));
vendorLive.post('/ping', asyncHandler(async (req, res) => {
  await LiveSession.updateOne({ astrologer: req.user.sub, endedAt: null }, { lastSeen: new Date() });
  sendResponse(res, 200, 'OK');
}));
vendorLive.post('/end', asyncHandler(async (req, res) => {
  await LiveSession.updateMany({ astrologer: req.user.sub, endedAt: null }, { endedAt: new Date() });
  sendResponse(res, 200, 'Live ended');
}));

export const userLive = express.Router();
userLive.get('/', asyncHandler(async (_req, res) => {
  const rows = await LiveSession.find(running()).populate('astrologer', 'name imageUrl category').sort({ createdAt: -1 }).limit(30).lean();
  sendResponse(res, 200, 'OK', rows.filter((r) => r.astrologer));
}));
userLive.post('/:id/join', asyncHandler(async (req, res) => {
  const s = mongoose.isValidObjectId(req.params.id) && (await LiveSession.findOne({ _id: req.params.id, ...running() }).populate('astrologer', 'name').lean());
  if (!s) throw new ApiError(404, 'This live has ended');
  const uid = 2 + Math.floor(Math.random() * 2_000_000_000);
  sendResponse(res, 200, 'OK', { title: s.title, astrologer: s.astrologer, ...connect(s._id, uid, RtcRole.SUBSCRIBER) });
}));

// WebRTC: pass connection messages between the astrologer and one viewer, only while that live is running
onSocketEvent('live:signal', async (user, payload = {}) => {
  const { liveId, to, data } = payload;
  const s = mongoose.isValidObjectId(liveId) && (await LiveSession.findOne({ _id: liveId, ...running() }).select('astrologer').lean());
  if (!s) throw new Error('This live has ended');
  if (user.role === 'VENDOR') {
    if (String(s.astrologer) !== user.sub || !mongoose.isValidObjectId(to)) throw new Error('Not your live');
    emitTo('USER', to, 'live:signal', { liveId, data });
  } else if (user.role === 'USER') emitTo('VENDOR', s.astrologer, 'live:signal', { liveId, from: user.sub, data });
});
