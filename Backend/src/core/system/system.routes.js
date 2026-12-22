/** Admin > Global > Env keys and Developer settings. Every change asks for the admin's password again. */
import express from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { Admin } from '../admin/admin.model.js';
import { listEnv, saveEnv, revealEnv } from './envSettings.js';
import { shared } from '../sharedLimits.js';
import { config } from '../../config/env.js';
import { revokeAllRefreshTokens } from '../auth/refreshToken.js';

const router = express.Router();
const careful = rateLimit({ ...shared('system'), windowMs: 10 * 60_000, max: 20, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many tries. Please wait a few minutes.' } });

// 403, not 401: a wrong password here must not sign the admin out
const checkPassword = async (req) => {
  const admin = await Admin.findById(req.user.sub).select('+passwordHash');
  if (!admin?.isActive || !(await bcrypt.compare(String(req.body?.password || ''), admin.passwordHash))) throw new ApiError(403, 'Wrong password');
  return admin;
};

// the signed-in admin changes their own password (the current one is asked for)
router.post('/password', careful, asyncHandler(async (req, res) => {
  const admin = await checkPassword(req);
  const next = String(req.body?.newPassword || '');
  if (next.length < 8) throw new ApiError(400, 'The new password must be at least 8 characters');
  if (next === String(req.body.password)) throw new ApiError(400, 'The new password must be different from the current one');
  admin.passwordHash = await bcrypt.hash(next, config.bcryptSaltRounds);
  await admin.save();
  await revokeAllRefreshTokens(admin._id); // other devices sign in again with the new password
  console.log(`admin password changed for ${admin.email}`);
  sendResponse(res, 200, 'Password changed');
}));

router.get('/env', asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await listEnv())));
router.post('/env/reveal', careful, asyncHandler(async (req, res) => {
  // already behind the admin login; saving a change still asks for the password
  const value = revealEnv(String(req.body?.key || ''));
  if (value === null) throw new ApiError(404, 'Unknown key');
  console.log(`env key ${req.body.key} shown to admin ${req.user.sub}`);
  sendResponse(res, 200, 'OK', { value });
}));
router.put('/env', careful, asyncHandler(async (req, res) => {
  const admin = await checkPassword(req);
  const changed = await saveEnv(req.body?.values);
  console.log(`env keys changed by ${admin.email}: ${changed.join(', ')}`);
  sendResponse(res, 200, 'Saved', await listEnv());
}));

// what can be wiped: things created by using the app. Accounts, products, content and settings are never here.
const DATA = [
  ['Order', 'Shop orders'], ['Booking', 'Consultation bookings'], ['Message', 'Chat messages'], ['CallSession', 'Call records'], ['LiveSession', 'Live video records'],
  ['Transaction', 'Wallet and payment transactions'], ['Payout', 'Payouts'], ['Notification', 'Notifications'], ['Complaint', 'Complaints'], ['Dispute', 'Disputes'],
  ['SupportTicket', 'Support tickets'], ['AiMessage', 'AI chat history'], ['AiUsage', 'AI daily usage'],
];
const counts = () => Promise.all(DATA.filter(([m]) => mongoose.models[m]).map(async ([key, label]) => ({ key, label, count: await mongoose.models[key].countDocuments() })));

router.get('/data', asyncHandler(async (_req, res) => sendResponse(res, 200, 'OK', await counts())));
router.post('/data/clear', careful, asyncHandler(async (req, res) => {
  const admin = await checkPassword(req);
  if (req.body?.confirm !== 'CLEAR') throw new ApiError(400, 'Type CLEAR to confirm');
  const chosen = DATA.map(([m]) => m).filter((m) => mongoose.models[m] && Array.isArray(req.body?.items) && req.body.items.includes(m));
  if (!chosen.length) throw new ApiError(400, 'Choose what to clear');
  for (const m of chosen) await mongoose.models[m].deleteMany({});
  console.log(`data cleared by ${admin.email}: ${chosen.join(', ')}`);
  sendResponse(res, 200, 'Cleared', await counts());
}));

export default router;
