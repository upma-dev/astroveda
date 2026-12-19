import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { signToken } from './auth.middleware.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';
import { cleanPartnerProfile } from '../../modules/vendor/partnerProfile.js';
import { assertComplete, getRequirements } from '../settings/partnerSignup.js';
import { notify } from '../notifications/notify.js';

/**
 * Creates the astrologer / vendor profile in one go. It only exists after this succeeds, so someone who leaves the
 * registration half way never shows up as a pending profile for the admin.
 */
export const registerPartner = asyncHandler(async (req, res) => {
  const { phone, accountType, name: verifiedName } = req.registration;
  if (await Astrologer.exists({ phone })) throw new ApiError(409, 'An account already exists with this number. Please log in.', { code: 'ALREADY_REGISTERED' });

  const set = cleanPartnerProfile(req.body);
  const name = set.name || verifiedName;
  const profile = { ...set, name };
  assertComplete(profile, await getRequirements(accountType), accountType);
  // a vendor has no consultations, so nothing consultation-related is stored for them
  if (accountType === 'vendor') for (const k of ['category', 'experience', 'languages', 'servicesOffered', 'servicePrices', 'requestedCharge', 'availability']) delete profile[k];

  const partner = await Astrologer.create({ ...profile, phone, accountType, status: 'pending' });
  await notify({ role: 'ADMIN', type: 'astrologer', title: accountType === 'vendor' ? 'New vendor registration' : 'New astrologer registration', body: `${name} is waiting for approval`, link: `/admin/astrology/astrologers/requests${accountType === 'vendor' ? '?tab=vendor' : ''}` });
  sendResponse(res, 201, 'Registration submitted', { token: signToken({ sub: String(partner._id), role: 'VENDOR' }), profile: partner, isNew: true });
});
