import bcrypt from 'bcryptjs';
import { Admin } from '../admin/admin.model.js';
import { issueSession, renewSession, revokeRefreshToken } from './refreshToken.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

export const login = asyncHandler(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const admin = await Admin.findOne({ email }).select('+passwordHash');
  const ok = admin && admin.isActive && (await bcrypt.compare(password, admin.passwordHash));
  if (!ok) throw new ApiError(401, 'Invalid email or password');

  sendResponse(res, 200, 'Login successful', {
    ...(await issueSession(admin._id, admin.role)),
    admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
  });
});

export const me = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.user.sub);
  if (!admin || !admin.isActive) throw new ApiError(401, 'Account not found');
  sendResponse(res, 200, 'OK', { id: admin._id, name: admin.name, email: admin.email, role: admin.role });
});

export const refresh = asyncHandler(async (req, res) => sendResponse(res, 200, 'OK', await renewSession(req.body?.refreshToken)));

/** Forgets one refresh token. Always answers OK: signing out must work even when the token is already gone. */
export const revoke = asyncHandler(async (req, res) => {
  if (typeof req.body?.refreshToken === 'string') await revokeRefreshToken(req.body.refreshToken);
  sendResponse(res, 200, 'Logged out');
});
