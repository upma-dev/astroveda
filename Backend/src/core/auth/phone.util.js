/** Normalises Indian mobile numbers to +91XXXXXXXXXX. Returns null when invalid. */
export const normalizePhone = (input) => {
  const digits = String(input ?? '').replace(/\D/g, '');
  const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null; // Indian mobiles start with 6, 7, 8 or 9
};
