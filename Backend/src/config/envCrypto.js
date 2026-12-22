/**
 * Encrypted .env values. A value looks like  enc:v1:<iv>:<tag>:<data>  (AES-256-GCM, key = ENV_ENCRYPTION_KEY, 64 hex chars).
 * Plain values still work, so a file can be encrypted in part. ENV_ENCRYPTION_KEY itself is never encrypted.
 */
import crypto from 'node:crypto';

export const PREFIX = 'enc:v1:';
export const KEY_NAME = 'ENV_ENCRYPTION_KEY';

const keyOf = (hex) => {
  if (!/^[a-f\d]{64}$/i.test(hex || '')) throw new Error(`${KEY_NAME} must be 64 hex characters (32 bytes)`);
  return Buffer.from(hex, 'hex');
};

export function encryptValue(plain, hex) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyOf(hex), iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return `${PREFIX}${iv.toString('base64url')}:${cipher.getAuthTag().toString('base64url')}:${data.toString('base64url')}`;
}

export function decryptValue(text, hex) {
  const [iv, tag, data] = text.slice(PREFIX.length).split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyOf(hex), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8');
}

/** Decrypts every encrypted value in process.env, in place. */
export function decryptEnv(env = process.env) {
  const hex = env[KEY_NAME];
  for (const [name, value] of Object.entries(env)) {
    if (name === KEY_NAME || !value?.startsWith(PREFIX)) continue;
    try { env[name] = decryptValue(value, hex); } catch (e) { throw new Error(`Could not decrypt ${name} in .env (${e.message}). Is ${KEY_NAME} the key it was encrypted with?`); }
  }
}
