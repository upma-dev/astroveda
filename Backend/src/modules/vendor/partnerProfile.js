import { ApiError } from '../../utils/ApiError.js';

const str = (v) => (typeof v === 'string' ? v : '');
const safeUrl = (u) => typeof u === 'string' && /^(\/uploads\/|https?:\/\/|enc:[a-f0-9]{16}\.[a-f0-9]{32}\.(jpg|png|webp)$)/.test(u);

const KYC_TEXT = {
  panNumber: { label: 'PAN number', fix: (v) => v.toUpperCase().replace(/\s/g, ''), ok: /^[A-Z]{5}[0-9]{4}[A-Z]$/, hint: 'like ABCDE1234F' },
  aadhaarNumber: { label: 'Aadhaar number', fix: (v) => v.replace(/[\s-]/g, ''), ok: /^[2-9][0-9]{11}$/, hint: '12 digits' },
  gstin: { label: 'GSTIN', fix: (v) => v.toUpperCase().replace(/\s/g, ''), ok: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, hint: 'like 23ABCDE1234F1Z5' },
  bankIfsc: { label: 'IFSC code', fix: (v) => v.toUpperCase().replace(/\s/g, ''), ok: /^[A-Z]{4}0[A-Z0-9]{6}$/, hint: 'like SBIN0001234' },
  bankAccount: { label: 'Bank account number', fix: (v) => v.replace(/\s/g, ''), ok: /^[0-9]{9,18}$/, hint: '9 to 18 digits' },
  upi: { label: 'UPI ID', fix: (v) => v.trim(), ok: /^[\w.-]{2,}@[A-Za-z]{2,}$/, hint: 'like name@bank' },
  bankHolder: { label: 'Account holder name', fix: (v) => v.trim().slice(0, 80), ok: /^.{2,80}$/, hint: 'at least 2 letters' },
  bankName: { label: 'Bank name', fix: (v) => v.trim().slice(0, 80), ok: /^.{2,80}$/, hint: '' },
};
const KYC_IMAGES = ['panImageUrl', 'aadhaarFrontUrl', 'aadhaarBackUrl', 'gstImageUrl', 'businessProofUrl', 'bankProofUrl'];

/** Validates the KYC / bank details a partner sends. Only the keys present are returned (an empty string clears a field). */
export const cleanKyc = (b = {}) => {
  const out = {};
  for (const [k, rule] of Object.entries(KYC_TEXT)) {
    if (typeof b[k] !== 'string') continue;
    const v = rule.fix(b[k]);
    if (v && !rule.ok.test(v)) throw new ApiError(400, `${rule.label} is not valid${rule.hint ? ` (${rule.hint})` : ''}`);
    out[k] = v;
  }
  for (const k of KYC_IMAGES) if (typeof b[k] === 'string') out[k] = safeUrl(b[k]) ? b[k] : '';
  return out;
};

/** Turns {kyc: {a: 1}} into {'kyc.a': 1} so a partial update never wipes the other KYC fields. */
export const flattenKyc = (set) => {
  const { kyc, ...rest } = set;
  if (kyc) for (const [k, v] of Object.entries(kyc)) rest[`kyc.${k}`] = v;
  return rest;
};

/**
 * Whitelists and validates the profile fields a partner (astrologer / vendor) may send, at registration and later in
 * "Profile". Only keys present in the body are returned, so it works for both a full form and a partial update.
 */
export const cleanPartnerProfile = (b = {}) => {
  const set = {};
  for (const k of ['name', 'email', 'bio', 'languages', 'category', 'imageUrl', 'city']) if (typeof b[k] === 'string') set[k] = b[k].trim().slice(0, 600);
  if (set.name !== undefined && set.name.length < 2) throw new ApiError(400, 'Please enter your full name');
  if (b.experience !== undefined && b.experience !== null && b.experience !== '') {
    const n = Number(b.experience);
    if (!(n >= 0 && n <= 80)) throw new ApiError(400, 'Experience must be between 0 and 80 years');
    set.experience = n;
  }
  if (b.requestedCharge !== undefined && b.requestedCharge !== null && b.requestedCharge !== '') {
    const n = Number(b.requestedCharge);
    if (!(n >= 0 && n <= 100000)) throw new ApiError(400, 'Invalid price');
    set.requestedCharge = n; // applied only after the admin approves it
  }
  for (const k of ['certifications', 'documents']) {
    if (Array.isArray(b[k])) set[k] = b[k].slice(0, 10).filter((d) => safeUrl(d?.url)).map((d) => ({ title: str(d.title).slice(0, 80), url: d.url }));
  }
  if (b.kyc && typeof b.kyc === 'object') { const k = cleanKyc(b.kyc); if (Object.keys(k).length) set.kyc = k; }
  if (Array.isArray(b.servicesOffered)) set.servicesOffered = b.servicesOffered.slice(0, 30).map((s) => str(s).slice(0, 80));
  if (Array.isArray(b.servicePrices)) {
    set.servicePrices = b.servicePrices.slice(0, 30)
      .map((p) => ({ name: str(p?.name).slice(0, 80), price: Math.round(Number(p?.price)) }))
      .filter((p) => p.name && p.price > 0 && p.price <= 100000);
  }
  if (Array.isArray(b.availability)) set.availability = b.availability.slice(0, 21).map((a) => ({ day: str(a.day).slice(0, 12), from: str(a.from).slice(0, 5), to: str(a.to).slice(0, 5) }));
  return set;
};
