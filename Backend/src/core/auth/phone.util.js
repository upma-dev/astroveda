/** Normalises Indian mobile numbers to +91XXXXXXXXXX. Returns null when invalid. */
export const normalizePhone = (input) => {
  const digits = String(input ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return null;
};
