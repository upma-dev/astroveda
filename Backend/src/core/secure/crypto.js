/**
 * AES-256-GCM encryption for identity documents and numbers. The key is DATA_ENCRYPTION_KEY (64 hex characters).
 * Whoever loses the key loses the data, so keep a copy of it somewhere safe.
 */
import crypto from 'crypto';
import { config } from '../../config/env.js';

const FILE_MARK = Buffer.from('AS1');
const TEXT_MARK = 'enc1:';

const key = () => {
  if (!/^[0-9a-f]{64}$/i.test(config.dataKey)) throw new Error('DATA_ENCRYPTION_KEY is missing or is not 64 hex characters');
  return Buffer.from(config.dataKey, 'hex');
};

export const encryptBuffer = (plain) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([FILE_MARK, iv, cipher.getAuthTag(), body]);
};

/** Throws when the data was changed or the key is wrong. */
export const decryptBuffer = (data) => {
  if (!data.subarray(0, 3).equals(FILE_MARK)) throw new Error('Not an encrypted file');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), data.subarray(3, 15));
  decipher.setAuthTag(data.subarray(15, 31));
  return Buffer.concat([decipher.update(data.subarray(31)), decipher.final()]);
};

export const encryptText = (v) => (typeof v !== 'string' || !v || v.startsWith(TEXT_MARK) ? v : TEXT_MARK + encryptBuffer(Buffer.from(v, 'utf8')).toString('base64'));

/** Older records are plain text and come back unchanged. A value that cannot be opened shows as empty, never as garbage. */
export const decryptText = (v) => {
  if (typeof v !== 'string' || !v.startsWith(TEXT_MARK)) return v;
  try {
    return decryptBuffer(Buffer.from(v.slice(TEXT_MARK.length), 'base64')).toString('utf8');
  } catch (e) {
    console.error('Could not decrypt a value:', e.message);
    return '';
  }
};
