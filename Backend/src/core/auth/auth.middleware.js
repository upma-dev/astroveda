import jwt from 'jsonwebtoken';
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

export const signToken = (payload) => jwt.sign(payload, config.jwtAccessSecret, { expiresIn: config.jwtAccessExpires });

/** Short-lived token for one purpose only (e.g. finishing a partner registration); it is never accepted as a login. */
export const signScopedToken = (payload, expiresIn = '30m') => jwt.sign(payload, config.jwtAccessSecret, { expiresIn });

/** What a scoped token carries, or null when it is expired, not ours or made for something else. */
export const readScopedToken = (token, purpose) => {
  try {
    const p = jwt.verify(String(token || ''), config.jwtAccessSecret);
    return p.purpose === purpose ? p : null;
  } catch { return null; }
};

export const registrationAuth = (req, _res, next) => {
  const header = req.headers.authorization || '';
  try {
    const p = jwt.verify(header.startsWith('Bearer ') ? header.slice(7) : '', config.jwtAccessSecret);
    if (p.purpose !== 'partner-register') throw new Error('wrong purpose');
    req.registration = p;
    next();
  } catch {
    next(new ApiError(401, 'Your registration session expired. Please verify your number again.'));
  }
};

export const authMiddleware = (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, 'Authentication required'));
  try {
    req.user = jwt.verify(token, config.jwtAccessSecret);
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired token'));
  }
};

/** Roles: 'ADMIN' | 'USER' | 'VENDOR'. The token's `sub` is the Admin / Customer / Astrologer id. */
export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new ApiError(403, 'Access denied for this account type'));

export const requireAdmin = requireRole('ADMIN');
