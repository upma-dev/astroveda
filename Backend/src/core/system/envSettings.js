/**
 * API keys and service settings the admin can change from Global > Env keys. A value saved there is encrypted in the
 * database and wins over .env; removing it goes back to .env. Every server on this database reads it within a minute.
 * The database address, login secret and encryption key are not here: the server needs them before it can read this.
 */
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { PREFIX, KEY_NAME, encryptValue, decryptValue } from '../../config/envCrypto.js';
import { Setting } from '../settings/setting.model.js';
import { encryptText, decryptText } from '../secure/crypto.js';

const KEY = 'system.env';
const row = (key, group, label, path, extra = {}) => ({ key, group, label, path, ...extra });

export const ENV_KEYS = [
  row('DATA_ENCRYPTION_KEY', 'Security keys', 'Encrypts Aadhaar / PAN / bank data (64 hex). Cannot be changed here once saved', 'dataKey', { secret: true, fixed: true }),
  row('JWT_ACCESS_SECRET', 'Security keys', 'Login token secret. Cannot be changed here once saved', 'jwtAccessSecret', { secret: true, fixed: true }),
  row('JWT_ACCESS_EXPIRES', 'Security keys', 'Login token life (for example 1h)', 'jwtAccessExpires'),
  row('JWT_REFRESH_DAYS', 'Security keys', 'Days a person stays signed in', 'refreshDays', { number: true }),
  row('BCRYPT_SALT_ROUNDS', 'Security keys', 'Password hashing rounds', 'bcryptSaltRounds', { number: true }),
  row('RAZORPAY_KEY_ID', 'Payments (Razorpay)', 'Key ID (starts with rzp_test_ or rzp_live_)', 'razorpay.keyId'),
  row('RAZORPAY_KEY_SECRET', 'Payments (Razorpay)', 'Key secret', 'razorpay.keySecret', { secret: true }),
  row('SMSINDIAHUB_API_KEY', 'SMS OTP (SMS India Hub)', 'API key', 'sms.apiKey', { secret: true }),
  row('SMSINDIAHUB_SENDER_ID', 'SMS OTP (SMS India Hub)', 'Sender ID (6 letters, approved on DLT)', 'sms.senderId', { check: [/^[A-Za-z]{6}$/, 'must be exactly 6 letters'] }),
  row('SMSINDIAHUB_ENTITY_ID', 'SMS OTP (SMS India Hub)', 'DLT Entity ID (PE ID)', 'sms.entityId', { check: [/^\d{10,24}$/, 'must be 10 to 24 digits'] }),
  row('SMSINDIAHUB_TEMPLATE_ID', 'SMS OTP (SMS India Hub)', 'DLT Template ID of the OTP message', 'sms.templateId', { check: [/^\d{10,24}$/, 'must be 10 to 24 digits'] }),
  row('SMSINDIAHUB_OTP_TEXT', 'SMS OTP (SMS India Hub)', 'OTP message, exactly as approved on DLT, with {#var#} where the OTP goes', 'sms.template', { check: [/\{#[^#{}]*#\}/, 'must contain {#var#} where the OTP goes'] }),
  row('DEFAULT_OTP', 'Test login', 'Test OTP code (empty = test login off). Works for every number only until the SMS OTP above is filled in', 'defaultOtp', { secret: true }),
  row('TEST_PHONE', 'Test login', 'User app: one mobile number that still opens with the test OTP after SMS is on (for the Play Store review). Empty = none', 'testPhone', { check: [/^(\+?91)?[6-9]\d{9}$/, 'must be a 10 digit mobile number'] }),
  row('TEST_PHONE_PARTNER', 'Test login', 'Astrologer login: one mobile number that still opens with the test OTP after SMS is on. Empty = none', 'testPhonePartner', { check: [/^(\+?91)?[6-9]\d{9}$/, 'must be a 10 digit mobile number'] }),
  row('TEST_PHONE_VENDOR', 'Test login', 'Vendor login: one mobile number that still opens with the test OTP after SMS is on. Not the astrologer\'s number: a number belongs to one of the two. Empty = none', 'testPhoneVendor', { check: [/^(\+?91)?[6-9]\d{9}$/, 'must be a 10 digit mobile number'] }),
  row('ANTHROPIC_BASE_URL', 'AI (Claude, paid)', 'Base URL (leave empty for the default)', null),
  row('AI_API_KEY', 'AI (main)', 'API key', 'aiApiKey', { secret: true }),
  row('AI_BASE_URL', 'AI (main)', 'Base URL', 'aiBaseUrl'),
  row('AI_MODEL', 'AI (main)', 'Model', 'aiModel'),
  row('AI2_API_KEY', 'AI (backup)', 'API key', 'ai2ApiKey', { secret: true }),
  row('AI2_BASE_URL', 'AI (backup)', 'Base URL', 'ai2BaseUrl'),
  row('AI2_MODEL', 'AI (backup)', 'Model', 'ai2Model'),
  row('ANTHROPIC_API_KEY', 'AI (Claude, paid)', 'API key', 'anthropicApiKey', { secret: true }),
  row('ANTHROPIC_MODEL', 'AI (Claude, paid)', 'Model', 'anthropicModel'),
  row('CLOUDFLARE_ACCOUNT_ID', 'AI (images: partner sketch)', 'Cloudflare Account ID', 'cloudflare.accountId'),
  row('CLOUDFLARE_API_TOKEN', 'AI (images: partner sketch)', 'Cloudflare Workers AI API token', 'cloudflare.apiToken', { secret: true }),
  row('GOOGLE_MAPS_API_KEY', 'Google Maps', 'API key (place suggestions)', null, { secret: true }),
  row('AGORA_APP_ID', 'Video and calls', 'Agora App ID', 'agoraAppId'),
  row('AGORA_APP_CERTIFICATE', 'Video and calls', 'Agora certificate', 'agoraAppCertificate', { secret: true }),
  row('CALL_PROVIDER', 'Video and calls', 'Call provider', 'callProvider', { options: ['auto', 'agora', 'webrtc'] }),
  row('CALL_RING_TIMEOUT_MS', 'Video and calls', 'Ring time before a call is missed (ms)', 'callRingTimeoutMs', { number: true }),
  row('STUN_URLS', 'Video and calls', 'WebRTC STUN servers (comma separated)', 'stunUrls', { list: true }),
  row('TURN_URLS', 'Video and calls', 'TURN server URLs (comma separated)', 'turn.urls', { list: true }),
  row('TURN_USERNAME', 'Video and calls', 'TURN username', 'turn.username'),
  row('TURN_CREDENTIAL', 'Video and calls', 'TURN password', 'turn.credential', { secret: true }),
  row('SMTP_HOST', 'E-mail', 'SMTP host', 'smtp.host'),
  row('SMTP_PORT', 'E-mail', 'SMTP port', 'smtp.port', { number: true }),
  row('SMTP_USER', 'E-mail', 'SMTP user', 'smtp.user'),
  row('SMTP_PASS', 'E-mail', 'SMTP password', 'smtp.pass', { secret: true }),
  row('SMTP_SECURE', 'E-mail', 'SSL/TLS from the start (true for port 465)', 'smtp.secure', { bool: true }),
  row('MAIL_FROM', 'E-mail', 'From name and address', 'mailFrom'),
  row('CLOUDINARY_CLOUD_NAME', 'Image storage', 'Cloudinary cloud name', 'cloudinary.cloudName'),
  row('CLOUDINARY_API_KEY', 'Image storage', 'Cloudinary API key', 'cloudinary.apiKey', { secret: true }),
  row('CLOUDINARY_API_SECRET', 'Image storage', 'Cloudinary API secret', 'cloudinary.apiSecret', { secret: true }),
  row('CLOUDINARY_FOLDER', 'Image storage', 'Cloudinary folder', 'cloudinary.folder'),
];

const read = (path) => path.split('.').reduce((o, p) => o?.[p], config);
const write = (path, value) => {
  const parts = path.split('.');
  const last = parts.pop();
  parts.reduce((o, p) => o[p], config)[last] = value;
};
// what .env (or the built-in default) gave, to go back to when a saved value is removed
const original = new Map(ENV_KEYS.map((k) => [k.key, { env: process.env[k.key], value: k.path ? read(k.path) : undefined }]));
let applied = new Set();
const listeners = [];
/** Call `fn` after values change (to drop a client that was built with the old key). */
export const onEnvChange = (fn) => listeners.push(fn);

const sealKey = () => process.env[KEY_NAME];
const seal = (v) => (sealKey() ? encryptValue(v, sealKey()) : encryptText(v));
const open = (v) => (v.startsWith(PREFIX) ? decryptValue(v, sealKey()) : decryptText(v));

const stored = async () => (await Setting.findOne({ key: KEY }).lean())?.value || {};

export const applyEnvSettings = async () => {
  const saved = await stored();
  const now = new Set();
  let changed = false;
  for (const k of ENV_KEYS) {
    const before = process.env[k.key];
    let text = '';
    try { text = saved[k.key] ? open(saved[k.key]) : ''; } catch { console.error(`saved ${k.key} could not be read (encryption key changed?)`); }
    if (text) {
      process.env[k.key] = text;
      if (k.path) write(k.path, k.list ? text.split(',').map((s) => s.trim()).filter(Boolean) : k.number ? Number(text) : k.bool ? text === 'true' : text);
      now.add(k.key);
    } else if (applied.has(k.key)) {
      const o = original.get(k.key);
      if (o.env === undefined) delete process.env[k.key]; else process.env[k.key] = o.env;
      if (k.path) write(k.path, o.value);
    }
    if (before !== process.env[k.key]) changed = true;
  }
  applied = now;
  if (changed) listeners.forEach((fn) => fn());
};

export const startEnvSettings = async () => {
  await applyEnvSettings().catch((e) => console.error('env settings:', e.message));
  setInterval(() => applyEnvSettings().catch(() => {}), 60_000).unref();
};

/** For the admin screen: secrets only show their last four characters. */
export const listEnv = async () => {
  const saved = await stored();
  const rows = ENV_KEYS.map(({ key, group, label, secret, fixed, options }) => {
    const value = String(process.env[key] || '');
    return { key, group, label, secret: Boolean(secret), options, locked: Boolean(fixed && saved[key]), source: saved[key] ? 'admin' : value ? 'env' : 'none', preview: !value ? '' : secret ? `••••${value.slice(-4)}` : value };
  });
  const own = String(process.env[KEY_NAME] || '');
  // the key that opens this page's saved values cannot be stored inside them: shown only, never changed here
  rows.unshift({ key: KEY_NAME, group: 'Security keys', label: 'Key that locks the saved values below. Lives only in the server .env', secret: true, locked: true, note: 'This key opens every value saved on this page, so it cannot be stored inside it. It lives in the server .env (ENV_ENCRYPTION_KEY) and must be backed up somewhere safe.', source: own ? 'env' : 'none', preview: own ? `\u2022\u2022\u2022\u2022${own.slice(-4)}` : '' });
  return rows;
};

/** The real value of one key, for the admin who asked (and proved their password). */
export const revealEnv = (key) => {
  if (key !== KEY_NAME && !ENV_KEYS.some((k) => k.key === key)) return null;
  return String(process.env[key] || '');
};

/** Re-locks every saved value with ENV_ENCRYPTION_KEY (older ones were locked with DATA_ENCRYPTION_KEY). */
export const resealAll = async () => {
  const saved = await stored();
  for (const [k, v] of Object.entries(saved)) if (typeof v === 'string' && !v.startsWith(PREFIX)) saved[k] = seal(decryptText(v));
  await Setting.findOneAndUpdate({ key: KEY }, { $set: { value: saved } }, { upsert: true });
};

/** `values`: { KEY: 'new value' } saves it, { KEY: '' } removes the saved one. */
export const saveEnv = async (values = {}) => {
  const saved = await stored();
  const changed = [];
  for (const { key, fixed, options, check } of ENV_KEYS) {
    if (typeof values[key] !== 'string') continue;
    const v = values[key].trim().slice(0, 500);
    if (v && options && !options.includes(v)) throw new ApiError(400, `${key} must be one of: ${options.join(', ')}`);
    if (v && check && !check[0].test(v)) throw new ApiError(400, `${key} ${check[1]}`);
    if (fixed && saved[key]) continue; // a key that locks data or logins is not changed from the screen
    if (v) saved[key] = seal(v); else delete saved[key];
    changed.push(key);
  }
  await Setting.findOneAndUpdate({ key: KEY }, { $set: { value: saved } }, { upsert: true });
  await applyEnvSettings();
  return changed;
};
