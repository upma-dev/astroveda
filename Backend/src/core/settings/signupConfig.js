import { Setting } from './setting.model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';

const KEY = 'app.signup';

/** Questions the app knows how to render and store. Admins choose which to ask, in which section, and whether they are required. */
export const BUILTIN_FIELDS = {
  name: { label: 'Full name', type: 'text', locked: true }, // always asked: it is the account's display name
  gender: { label: 'Gender', type: 'gender' },
  email: { label: 'Email', type: 'email' },
  dob: { label: 'Date of birth', type: 'date' },
  birthTime: { label: 'Time of birth', type: 'time' },
  birthPlace: { label: 'Birth place', type: 'text' },
  interests: { label: 'What do you need help with?', type: 'topics' },
  language: { label: 'Preferred language for consultation', type: 'language' },
  address: { label: 'Delivery address', type: 'address' },
  familyMembers: { label: 'Family members', type: 'family' },
};

const S = '/seed/signup/';
export const DEFAULT_STEPS = [
  { key: 'about', title: 'About you', hint: 'So that astrologers can address you properly', image: `${S}name.jpg`, enabled: true, optional: false, fields: ['name', 'gender', 'email'] },
  { key: 'birth', title: 'Birth details', hint: 'Used to prepare your Kundli and daily horoscope', image: `${S}tob.jpg`, enabled: true, optional: true, fields: ['dob', 'birthTime', 'birthPlace'] },
  { key: 'interests', title: 'What do you need help with?', hint: 'We will show the most relevant astrologers first', image: `${S}gender.jpg`, enabled: true, optional: true, fields: ['interests', 'language'] },
  { key: 'address', title: 'Saved address', hint: 'For delivery of gemstones, rudraksha and other products', image: `${S}pob.jpg`, enabled: true, optional: true, fields: ['address'] },
  { key: 'family', title: 'Family members', hint: 'Book kundli and consultations for your family too', image: `${S}dob.jpg`, enabled: true, optional: true, fields: ['familyMembers'] },
].map((s) => ({ ...s, fields: s.fields.map((key) => ({ key, ...BUILTIN_FIELDS[key], required: key === 'name', enabled: true })) }));

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const slug = (v, fallback) => text(v, 30).toLowerCase().replace(/[^a-z0-9_]/g, '_') || fallback;
const safeImage = (u) => (typeof u === 'string' && /^(\/|https?:\/\/)/.test(u.trim()) ? u.trim().slice(0, 500) : '');
export const CUSTOM_KEY = /^custom_[a-z0-9_]{1,30}$/;

/** Turns whatever is stored into a config the app can trust: unknown fields dropped, limits applied, name always present. */
export const sanitizeSignup = (value) => {
  const raw = Array.isArray(value?.steps) ? value.steps : DEFAULT_STEPS;
  const used = new Set();
  const steps = raw.slice(0, 10).map((s, i) => {
    const fields = [];
    for (const f of (Array.isArray(s?.fields) ? s.fields : []).slice(0, 14)) {
      const key = text(f?.key, 40);
      if (!key || used.has(key)) continue;
      if (BUILTIN_FIELDS[key]) {
        used.add(key);
        fields.push({ key, ...BUILTIN_FIELDS[key], label: text(f.label, 80) || BUILTIN_FIELDS[key].label, required: key === 'name' ? true : f.required === true, enabled: key === 'name' ? true : f.enabled !== false });
      } else if (CUSTOM_KEY.test(key) && ['text', 'choice'].includes(f.type) && text(f.label, 80)) {
        const options = f.type === 'choice' ? (Array.isArray(f.options) ? f.options : []).map((o) => text(o, 40)).filter(Boolean).slice(0, 12) : [];
        if (f.type === 'choice' && options.length < 2) continue;
        used.add(key);
        fields.push({ key, type: f.type, label: text(f.label, 80), required: f.required === true, enabled: f.enabled !== false, options });
      }
    }
    return { key: slug(s?.key, `section_${i + 1}`), title: text(s?.title, 60) || 'Details', hint: text(s?.hint, 140), image: safeImage(s?.image), enabled: s?.enabled !== false, optional: s?.optional === true, fields };
  });
  // the account needs a name, so it is put back into the first section if the admin removed it
  if (!used.has('name')) {
    const first = steps[0] || { key: 'about', title: 'About you', hint: '', image: '', enabled: true, optional: false, fields: [] };
    first.fields.unshift({ key: 'name', ...BUILTIN_FIELDS.name, required: true, enabled: true });
    if (!steps.length) steps.push(first);
  }
  const key0 = steps.find((s) => s.fields.some((f) => f.key === 'name'));
  key0.enabled = true; key0.optional = false; // the section holding the name can't be hidden or skipped
  return { steps };
};

const catalog = () => Object.entries(BUILTIN_FIELDS).map(([key, f]) => ({ key, ...f }));

/** Public: the registration form the user app should show (also used by the admin editor). */
export const getSignupConfig = asyncHandler(async (_req, res) => {
  const stored = (await Setting.findOne({ key: KEY }).lean())?.value;
  sendResponse(res, 200, 'OK', { ...sanitizeSignup(stored), catalog: catalog() });
});

/** Admin: save the registration form. `{}` (or no steps) resets to the defaults. */
export const putSignupConfig = asyncHandler(async (req, res) => {
  if (req.body && typeof req.body !== 'object') throw new ApiError(400, 'Invalid config');
  const clean = req.body?.steps ? sanitizeSignup(req.body) : {};
  await Setting.findOneAndUpdate({ key: KEY }, { $set: { value: clean } }, { upsert: true });
  sendResponse(res, 200, 'Saved', { ...sanitizeSignup(clean), catalog: catalog() });
});
