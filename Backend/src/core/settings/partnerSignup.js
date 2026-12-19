import { Setting } from './setting.model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const KEY = 'app.partnerSignup';
const BOTH = ['astrologer', 'vendor'];

/** What an astrologer / vendor can be asked to provide when registering. The admin picks which of these are compulsory. */
export const PARTNER_FIELDS = {
  imageUrl: { label: 'Profile photo', for: BOTH },
  email: { label: 'Email', for: BOTH },
  city: { label: 'City', for: BOTH },
  category: { label: 'Specialization', for: ['astrologer'] },
  experience: { label: 'Experience (years)', for: ['astrologer'] },
  languages: { label: 'Languages', for: ['astrologer'] },
  bio: { label: 'About you / business description', for: BOTH },
  servicesOffered: { label: 'Services offered', for: ['astrologer'] },
  requestedCharge: { label: 'Consultation price', for: ['astrologer'] },
  certifications: { label: 'Certificates', for: BOTH },
  pan: { label: 'PAN card (number + photo)', for: BOTH },
  aadhaar: { label: 'Aadhaar card (number + front photo)', for: BOTH },
  bank: { label: 'Bank account (for payouts)', for: BOTH },
  gst: { label: 'GST certificate (GSTIN + photo)', for: ['vendor'] },
  businessProof: { label: 'Business / shop proof', for: ['vendor'] },
  documents: { label: 'Other documents', for: BOTH },
};

const DEFAULTS = {
  astrologer: ['imageUrl', 'category', 'experience', 'languages', 'bio', 'pan', 'aadhaar', 'bank'],
  vendor: ['bio', 'pan', 'aadhaar', 'bank'],
};

// a vendor sells goods for money, so these are compulsory whatever the admin's settings say
const LOCKED = { astrologer: [], vendor: ['pan', 'aadhaar', 'bank', 'gst', 'businessProof'] };

const sanitize = (v) => {
  const out = {};
  for (const type of BOTH) {
    const list = Array.isArray(v?.[type]?.required) ? v[type].required : DEFAULTS[type];
    out[type] = { required: [...new Set([...list, ...LOCKED[type]])].filter((k) => PARTNER_FIELDS[k]?.for.includes(type)), locked: LOCKED[type] };
  }
  return out;
};

export const getRequirements = async (accountType) => sanitize((await Setting.findOne({ key: KEY }).lean())?.value)[accountType].required;

// KYC items live inside `kyc`: each one needs all of its parts
const KYC_PARTS = { pan: ['panNumber', 'panImageUrl'], aadhaar: ['aadhaarNumber', 'aadhaarFrontUrl'], bank: ['bankHolder', 'bankAccount', 'bankIfsc'], gst: ['gstin', 'gstImageUrl'], businessProof: ['businessProofUrl'] };

// a vendor also has to show the back of the Aadhaar card and a cheque / passbook
const VENDOR_PARTS = { aadhaar: [...KYC_PARTS.aadhaar, 'aadhaarBackUrl'], bank: [...KYC_PARTS.bank, 'bankProofUrl'] };

const filled = (set, key, accountType) => {
  const parts = (accountType === 'vendor' && VENDOR_PARTS[key]) || KYC_PARTS[key];
  if (parts) return parts.every((p) => typeof set.kyc?.[p] === 'string' && set.kyc[p].trim() !== '');
  const v = set[key];
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'number') return true; // 0 years of experience is still an answer
  return typeof v === 'string' && v.trim() !== '';
};

/** Throws a 400 naming every compulsory item that is still empty. */
export const assertComplete = (set, required, accountType) => {
  const missing = required.filter((k) => !filled(set, k, accountType));
  if (missing.length) {
    throw new ApiError(400, `Please complete: ${missing.map((k) => PARTNER_FIELDS[k].label).join(', ')}`, { code: 'INCOMPLETE_PROFILE', fields: missing });
  }
};

const catalog = () => Object.entries(PARTNER_FIELDS).map(([key, f]) => ({ key, ...f }));

export const getPartnerSignup = asyncHandler(async (_req, res) => {
  sendResponse(res, 200, 'OK', { ...sanitize((await Setting.findOne({ key: KEY }).lean())?.value), catalog: catalog() });
});

export const putPartnerSignup = asyncHandler(async (req, res) => {
  if (req.body && typeof req.body !== 'object') throw new ApiError(400, 'Invalid config');
  const clean = sanitize(req.body);
  await Setting.findOneAndUpdate({ key: KEY }, { $set: { value: clean } }, { upsert: true });
  sendResponse(res, 200, 'Saved', { ...clean, catalog: catalog() });
});
