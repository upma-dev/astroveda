import express from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import { getChat, sendMessage } from './chat.service.js';

// Same handlers for the user app and the partner app; the person's role comes from the verified token.
const router = express.Router();
const sendLimiter = rateLimit({ windowMs: 60 * 1000, max: 40, keyGenerator: (req) => req.user.sub, standardHeaders: true, legacyHeaders: false });

router.get('/:bookingId', asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await getChat(req.user, req.params.bookingId))));
router.post('/:bookingId/messages', sendLimiter, asyncHandler(async (req, res) => sendResponse(res, 201, 'Sent', await sendMessage(req.user, req.params.bookingId, req.body?.text))));

export default router;
