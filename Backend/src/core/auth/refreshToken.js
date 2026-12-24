/**
 * Long-lived login. The short access token (JWT_ACCESS_EXPIRES) is renewed with a refresh token, so a person stays
 * signed in for weeks. Only a hash of the refresh token is stored. Every renewal hands out a new one; the old one keeps
 * working for a few seconds so two open tabs renewing together do not sign each other out.
 */
import mongoose from 'mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { signToken } from './auth.middleware.js';
import { Admin } from '../admin/admin.model.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';

const GRACE_MS = 30 * 1000;
const DAY = 86400 * 1000;

const RefreshToken = mongoose.model('RefreshToken', new mongoose.Schema({
  hash: { type: String, unique: true, required: true },
  sub: { type: String, required: true, index: true },
  role: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }, // the database removes it after this moment
}));

const hash = (token) => createHash('sha256').update(String(token)).digest('hex');
// admins sign in again sooner than customers and partners
const lifetime = (role) => (role === 'USER' || role === 'VENDOR' ? config.refreshDays : Math.min(config.refreshDays, 7)) * DAY;

const create = async (sub, role) => {
  const token = randomBytes(48).toString('base64url');
  await RefreshToken.create({ hash: hash(token), sub: String(sub), role, expiresAt: new Date(Date.now() + lifetime(role)) });
  return token;
};

/** What every login answers with: the short access token and the refresh token that renews it. */
export const issueSession = async (sub, role) => ({ token: signToken({ sub: String(sub), role }), refreshToken: await create(sub, role) });

/** Ends one refresh token (admin logout) or all of an account's (user / partner logout, every device). */
export const revokeRefreshToken = (token) => RefreshToken.deleteOne({ hash: hash(token) });
export const revokeAllRefreshTokens = (sub) => RefreshToken.deleteMany({ sub: String(sub) });

const stillAllowed = async (role, sub, issuedAt) => {
  if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
    const a = await Admin.findById(sub).select('isActive').lean();
    return Boolean(a?.isActive);
  }
  const Model = role === 'USER' ? Customer : role === 'VENDOR' ? Astrologer : null;
  if (!Model) return false;
  const me = await Model.findById(sub).select('status loggedOutAt').lean();
  if (!me || ['deleted', 'blocked'].includes(me.status) || (role === 'VENDOR' && ['rejected', 'suspended'].includes(me.status))) return false;
  return !(me.loggedOutAt && issuedAt < me.loggedOutAt);
};

/** Swaps a refresh token for a new access token and a new refresh token. */
export const renewSession = async (token) => {
  const bad = () => new ApiError(401, 'Your session has expired. Please log in again.');
  if (typeof token !== 'string' || !token) throw bad();
  const old = await RefreshToken.findOne({ hash: hash(token) });
  if (!old || old.expiresAt <= new Date() || !(await stillAllowed(old.role, old.sub, old.createdAt))) throw bad();
  const closes = new Date(Date.now() + GRACE_MS);
  if (old.expiresAt > closes) await RefreshToken.updateOne({ _id: old._id }, { $set: { expiresAt: closes } });
  if (old.role === 'USER') await Customer.updateOne({ _id: old.sub }, { $set: { lastActiveAt: new Date() } }, { timestamps: false });
  return issueSession(old.sub, old.role);
};
