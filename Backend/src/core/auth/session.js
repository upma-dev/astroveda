import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/response.js';
import { PushToken } from '../notifications/push.js';
import { revokeAllRefreshTokens } from './refreshToken.js';

/**
 * Router guard for a signed-in user / partner: the account must still exist, and the token must have been issued after
 * the last logout.
 */
export const liveSession = (Model) => async (req, res, next) => {
  try {
    const me = await Model.findById(req.user.sub).select('status loggedOutAt').lean();
    if (!me || me.status === 'deleted') return res.status(401).json({ success: false, message: 'This account no longer exists' });
    // `iat` is in whole seconds, so a login in the same second as a logout still counts
    if (me.loggedOutAt && req.user.iat < Math.floor(me.loggedOutAt.getTime() / 1000)) return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
    return next();
  } catch (e) { return next(e); }
};

/** Ends every session of the account (all devices) and stops notifications to them. */
export const logout = (Model) => asyncHandler(async (req, res) => {
  await Model.updateOne({ _id: req.user.sub }, { $set: { loggedOutAt: new Date() } });
  await PushToken.deleteMany({ user: req.user.sub });
  await revokeAllRefreshTokens(req.user.sub);
  sendResponse(res, 200, 'Logged out');
});
