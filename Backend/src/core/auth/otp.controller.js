import { config } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { signScopedToken } from './auth.middleware.js';
import { issueSession } from './refreshToken.js';
import { normalizePhone } from './phone.util.js';
import { createCode, codeNotSent, useCode, VALID_MINUTES } from './otp.store.js';
import { sendOtpSms, smsReady } from '../sms/smsIndiaHub.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';

const ROLES = ['USER', 'VENDOR'];

const readRequest = (body = {}) => {
  const phone = normalizePhone(body.phone);
  if (!phone) throw new ApiError(400, 'Enter a valid mobile number: 10 digits, starting with 6, 7, 8 or 9');
  if (!ROLES.includes(body.role)) throw new ApiError(400, 'role must be USER or VENDOR');
  // "login" is the safe default: an app that forgets to say so can never create an account by accident.
  const accountType = body.role === 'VENDOR' && ['astrologer', 'vendor'].includes(body.accountType) ? body.accountType : null;
  return { phone, role: body.role, intent: body.intent === 'signup' ? 'signup' : 'login', accountType };
};

/**
 * The shared test OTP opens every account, so it only works while SMS is not set up. After that it works for three
 * numbers at most: one customer, one astrologer and one vendor, chosen by the admin (Env keys > Test login).
 */
const isTestLogin = ({ phone, role, accountType }) => {
  const testOn = Boolean(config.useDefaultOtp && config.defaultOtp);
  const partner = { astrologer: [config.testPhonePartner], vendor: [config.testPhoneVendor] }[accountType] || [config.testPhonePartner, config.testPhoneVendor]; // an older app does not say which of the two it is
  const allowed = role === 'VENDOR' ? partner : [config.testPhone];
  if (smsReady()) return Boolean(config.defaultOtp) && allowed.some((n) => n && phone === normalizePhone(n));
  if (!testOn) throw new ApiError(501, 'SMS OTP provider is not configured yet');
  return true;
};

/**
 * Login only works for numbers that already have an account, sign up only for numbers that don't.
 * The `code` lets the apps show the right popup ("create an account" / "log in instead").
 */
const checkIntent = async ({ phone, role, intent, accountType }) => {
  const account = await (role === 'USER' ? Customer : Astrologer).findOne({ phone }).select('accountType').lean();
  if (intent === 'login' && !account) throw new ApiError(404, 'No account found with this number. Please sign up first.', { code: 'NOT_REGISTERED' });
  if (intent === 'signup' && account) throw new ApiError(409, 'An account already exists with this number. Please log in.', { code: 'ALREADY_REGISTERED' });
  // the astrologer app and the vendor app are separate logins: a number belongs to exactly one of them
  const actual = account?.accountType || 'astrologer';
  if (intent === 'login' && role === 'VENDOR' && accountType && actual !== accountType) {
    throw new ApiError(409, `This number is registered as ${actual === 'vendor' ? 'a vendor' : 'an astrologer'}. Please use the ${actual === 'vendor' ? 'Vendor' : 'Astrologer'} login.`, { code: 'WRONG_ACCOUNT_TYPE', actual });
  }
};

export const sendOtp = asyncHandler(async (req, res) => {
  const r = readRequest(req.body);
  const test = isTestLogin(r);
  await checkIntent(r); // fail before sending an OTP the person cannot use
  if (!test) {
    const code = await createCode(r.role, r.phone);
    try { await sendOtpSms(r.phone, code, VALID_MINUTES); } catch (e) {
      console.error('otp sms:', e.message);
      await codeNotSent(r.role, r.phone);
      throw new ApiError(502, 'The OTP could not be sent. Please try again in a moment.');
    }
    return sendResponse(res, 200, 'OTP sent', { testMode: false, hint: '' });
  }
  // on a public server the code is never told to the visitor: only whoever set it knows it
  sendResponse(res, 200, 'OTP sent', { testMode: true, hint: config.nodeEnv === 'production' ? '' : `Test mode: use OTP ${config.defaultOtp}` });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const r = readRequest(req.body);
  const { phone, role, intent } = r;
  if (!isTestLogin(r)) await useCode(role, phone, req.body.otp);
  else if (String(req.body.otp) !== config.defaultOtp) throw new ApiError(401, 'Incorrect OTP');
  await checkIntent(r);
  const name = typeof req.body.name === 'string' ? req.body.name.trim().slice(0, 80) : '';

  if (role === 'USER') {
    let user = await Customer.findOne({ phone });
    const isNew = intent === 'signup';
    if (isNew) user = await Customer.create({ phone, name: name || 'New User' });
    if (user.status === 'blocked') throw new ApiError(403, 'This account is blocked. Contact support.');
    const now = new Date();
    await Customer.updateOne({ _id: user._id }, { $set: { lastLoginAt: now, lastActiveAt: now } }, { timestamps: false });
    return sendResponse(res, 200, isNew ? 'Account created' : 'Login successful', { ...(await issueSession(user._id, role)), profile: user, isNew });
  }

  // VENDOR = astrologer / vendor.
  const isNew = intent === 'signup';
  if (isNew) {
    // The account is NOT created yet: the number is only verified. The profile is created, and the admin told, once the
    // person has filled everything the admin requires (POST /auth/partner/register with this registrationToken).
    if (!name) throw new ApiError(400, 'Name is required to register as an astrologer / vendor');
    if (!r.accountType) throw new ApiError(400, 'Choose whether you are registering as an astrologer or a vendor');
    return sendResponse(res, 200, 'Number verified', { isNew: true, registration: true, registrationToken: signScopedToken({ purpose: 'partner-register', phone, accountType: r.accountType, name }), phone, accountType: r.accountType, name });
  }
  const vendor = await Astrologer.findOne({ phone });
  if (['rejected', 'suspended'].includes(vendor.status)) throw new ApiError(403, `Your account is ${vendor.status}. Contact support.`);
  sendResponse(res, 200, 'Login successful', { ...(await issueSession(vendor._id, role)), profile: vendor, isNew: false });
});
