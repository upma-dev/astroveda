/**
 * API keys and service settings the admin can change from Global > Env keys. A value saved there is encrypted in the
 * database and wins over .env; removing it goes back to .env. Every server on this database reads it within a minute.
 * The database address, login secret and encryption key are not here: the server needs them before it can read this.
 */
import { config } from '../../config/env.js';
import { Setting } from '../settings/setting.model.js';
import { encryptText, decryptText } from '../secure/crypto.js';

const KEY = 'system.env';
const row = (key, group, label, path, extra = {}) => ({ key, group, label, path, ...extra });

export const ENV_KEYS = [
  row('AI_API_KEY', 'AI (main)', 'API key', 'aiApiKey', { secret: true }),
  row('AI_BASE_URL', 'AI (main)', 'Base URL', 'aiBaseUrl'),
  row('AI_MODEL', 'AI (main)', 'Model', 'aiModel'),
  row('AI2_API_KEY', 'AI (backup)', 'API key', 'ai2ApiKey', { secret: true }),
  row('AI2_BASE_URL', 'AI (backup)', 'Base URL', 'ai2BaseUrl'),
  row('AI2_MODEL', 'AI (backup)', 'Model', 'ai2Model'),
  row('ANTHROPIC_API_KEY', 'AI (Claude, paid)', 'API key', 'anthropicApiKey', { secret: true }),
  row('ANTHROPIC_MODEL', 'AI (Claude, paid)', 'Model', 'anthropicModel'),
  row('GOOGLE_MAPS_API_KEY', 'Google Maps', 'API key (place suggestions)', null, { secret: true }),
  row('AGORA_APP_ID', 'Video and calls', 'Agora App ID', 'agoraAppId'),
  row('AGORA_APP_CERTIFICATE', 'Video and calls', 'Agora certificate', 'agoraAppCertificate', { secret: true }),
  row('TURN_URLS', 'Video and calls', 'TURN server URLs (comma separated)', 'turn.urls', { list: true }),
  row('TURN_USERNAME', 'Video and calls', 'TURN username', 'turn.username'),
  row('TURN_CREDENTIAL', 'Video and calls', 'TURN password', 'turn.credential', { secret: true }),
  row('SMTP_HOST', 'E-mail', 'SMTP host', 'smtp.host'),
  row('SMTP_PORT', 'E-mail', 'SMTP port', 'smtp.port', { number: true }),
  row('SMTP_USER', 'E-mail', 'SMTP user', 'smtp.user'),
  row('SMTP_PASS', 'E-mail', 'SMTP password', 'smtp.pass', { secret: true }),
  row('MAIL_FROM', 'E-mail', 'From name and address', 'mailFrom'),
  row('CLOUDINARY_CLOUD_NAME', 'Image storage', 'Cloudinary cloud name', 'cloudinary.cloudName'),
  row('CLOUDINARY_API_KEY', 'Image storage', 'Cloudinary API key', 'cloudinary.apiKey', { secret: true }),
  row('CLOUDINARY_API_SECRET', 'Image storage', 'Cloudinary API secret', 'cloudinary.apiSecret', { secret: true }),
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

const stored = async () => (await Setting.findOne({ key: KEY }).lean())?.value || {};

export const applyEnvSettings = async () => {
  const saved = await stored();
  const now = new Set();
  let changed = false;
  for (const k of ENV_KEYS) {
    const before = process.env[k.key];
    let text = '';
    try { text = saved[k.key] ? decryptText(saved[k.key]) : ''; } catch { console.error(`saved ${k.key} could not be read (encryption key changed?)`); }
    if (text) {
      process.env[k.key] = text;
      if (k.path) write(k.path, k.list ? text.split(',').map((s) => s.trim()).filter(Boolean) : k.number ? Number(text) : text);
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
  return ENV_KEYS.map(({ key, group, label, secret }) => {
    const value = String(process.env[key] || '');
    return { key, group, label, secret: Boolean(secret), source: saved[key] ? 'admin' : value ? 'env' : 'none', preview: !value ? '' : secret ? `••••${value.slice(-4)}` : value };
  });
};

/** `values`: { KEY: 'new value' } saves it, { KEY: '' } removes the saved one. */
export const saveEnv = async (values = {}) => {
  const saved = await stored();
  const changed = [];
  for (const { key } of ENV_KEYS) {
    if (typeof values[key] !== 'string') continue;
    const v = values[key].trim().slice(0, 500);
    if (v) saved[key] = encryptText(v); else delete saved[key];
    changed.push(key);
  }
  await Setting.findOneAndUpdate({ key: KEY }, { $set: { value: saved } }, { upsert: true });
  await applyEnvSettings();
  return changed;
};
