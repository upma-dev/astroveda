import express from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import * as calls from './call.service.js';

// Same handlers for the user app and the vendor app; the caller's role comes from the verified token.
const router = express.Router();
const actor = (req) => req.user;

router.post('/', asyncHandler(async (req, res) => {
  const { session, existing } = await calls.startCall(actor(req), req.body?.bookingId);
  sendResponse(res, existing ? 200 : 201, existing ? 'Call already in progress' : 'Calling', { callId: session._id, existing });
}));
router.get('/:id', asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await calls.getCall(actor(req), req.params.id))));
router.get('/:id/join', asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await calls.joinInfo(actor(req), req.params.id))));
router.post('/:id/answer', asyncHandler(async (req, res) => { await calls.answerCall(actor(req), req.params.id); sendResponse(res, 200, 'Answered', {}); }));
router.post('/:id/decline', asyncHandler(async (req, res) => { await calls.declineCall(actor(req), req.params.id); sendResponse(res, 200, 'Declined', {}); }));
router.post('/:id/end', asyncHandler(async (req, res) => { const s = await calls.endCall(actor(req), req.params.id); sendResponse(res, 200, 'Ended', { durationSec: s.durationSec }); }));
router.post('/:id/fallback', asyncHandler(async (req, res) => { await calls.switchToWebrtc(actor(req), req.params.id); sendResponse(res, 200, 'Switched to WebRTC', {}); }));

export default router;
