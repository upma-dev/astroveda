import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { Horoscope } from '../../modules/astrology/admin/models/astroContent.model.js';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Setting } from '../settings/setting.model.js';
import { completeText } from '../../modules/assistant/assistant.controller.js';
import { SIGNS, moonSign, predictionFor } from '../../utils/jyotish.js';
import { horoscopeText, periodDates } from '../../utils/horoscope.js';
import { MessageLog, indiaNow } from './daily.service.js';
import { deliver } from './broadcast.service.js';
import { RASHI } from './daily.content.js';
import { inHindi } from './hindi.js';
import { hindiReaders } from '../settings/uiLanguage.js';

/** Today's twelve predictions in one AI call, based on where the Moon really is. {} when the AI does not answer properly. */
const aiDaily = async (day) => {
  const moon = SIGNS.map((s) => `${s}: Moon in house ${predictionFor(s, new Date(`${day}T06:30:00Z`)).house}`).join('; ');
  const text = await completeText({
    system: 'You are a Vedic astrologer. Write a daily horoscope in simple Hinglish (Hindi in Latin letters), warm and practical, 2 to 3 sentences per sign, under 300 characters each, with one small remedy. No fear, no medical or money guarantees. Reply with only a JSON object whose keys are the twelve English sign names and whose values are the text.',
    prompt: `Date: ${day}. Base each sign on the Moon's house counted from it. ${moon}`,
    maxTokens: 4000,
  });
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return {}; }
};

/** What the app shows of a stored horoscope: the English one; the text as written while there is no English yet. */
export const englishOf = (h) => h?.contentEn || h?.content || '';

const VERSIONS = [
  {
    field: 'contentEn', filter: {}, retryAt: 0, valid: () => true,
    ready: (h) => horoscopeText(h.sign, h.period, h.publishDate, true),
    system: 'You translate horoscopes written in Hinglish (Hindi in Latin letters) or Hindi into simple, natural English. Keep the meaning, emojis and line breaks; add nothing. Text that is already English stays as it is. Reply with only a JSON object with the same keys.',
  },
  {
    field: 'contentHi', filter: { period: 'daily' }, retryAt: 0, valid: (text) => /[\u0900-\u097F]/.test(text),
    ready: (h) => predictionFor(h.sign, new Date(`${h.publishDate}T06:30:00Z`)).textHi,
    system: 'You rewrite horoscopes written in Hinglish (Hindi in Latin letters) or English in simple, natural Hindi in Devanagari script, with no Latin letters. Keep the meaning, emojis and line breaks; add nothing. Text that is already in Devanagari stays as it is. Reply with only a JSON object with the same keys.',
  },
];
/** Gives every current horoscope without this version (English or Hindi) one: ready-made for the calculated texts, by the AI for the rest. */
const fillVersion = async (version) => {
  const { field, filter, ready, valid, system } = version;
  const rest = [];
  for (const h of await Horoscope.find({ ...filter, [field]: { $in: ['', null] } }).lean()) {
    if (h.content === horoscopeText(h.sign, h.period, h.publishDate)) await Horoscope.updateOne({ _id: h._id, content: h.content }, { $set: { [field]: ready(h) } });
    else rest.push(h);
  }
  if (!rest.length || Date.now() < version.retryAt) return;
  for (let i = 0; i < rest.length; i += 12) {
    const part = rest.slice(i, i + 12);
    const text = await completeText({
      system,
      prompt: JSON.stringify(Object.fromEntries(part.map((h, n) => [n, h.content]))),
      maxTokens: 4000,
    });
    let done = {};
    try { done = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { /* tried again later */ }
    for (const [n, h] of part.entries()) {
      // `content` in the filter: the admin may have rewritten it meanwhile
      if (typeof done[n] === 'string' && done[n].trim() && valid(done[n])) await Horoscope.updateOne({ _id: h._id, content: h.content }, { $set: { [field]: done[n].trim().slice(0, 4000) } });
      else version.retryAt = Date.now() + 30 * 60_000; // do not ask a busy AI every five minutes
    }
  }
};

/**
 * Creates whatever is missing for today, this week and this month, and removes what is out of date. An entry that already
 * exists (made earlier or written by the admin) is never changed. The id comes from sign + period + date, so two servers
 * on one database cannot double up. The daily text is written by the AI; if it fails, it is worked out here instead.
 */
export const fillHoroscopes = async (now = new Date()) => {
  let made = 0;
  for (const [period, publishDate] of Object.entries(periodDates(now))) {
    const have = new Set(await Horoscope.distinct('sign', { period, publishDate }));
    const missing = SIGNS.filter((s) => !have.has(s));
    const ai = period === 'daily' && missing.length ? await aiDaily(publishDate) : {};
    for (const sign of missing) {
      const _id = createHash('sha1').update(`${sign}|${period}|${publishDate}`).digest('hex').slice(0, 24);
      const written = typeof ai[sign] === 'string' ? ai[sign].trim().slice(0, 1000) : '';
      try {
        await Horoscope.create({ _id, sign, period, publishDate, content: written || horoscopeText(sign, period, publishDate) });
        made += 1;
      } catch (e) {
        if (e.code !== 11000) throw e;
      }
    }
    // yesterday's (last week's, last month's) goes once the new one is there
    await Horoscope.deleteMany({ period, publishDate: { $lt: publishDate } });
  }
  for (const version of VERSIONS) await fillVersion(version);
  return made;
};

// ---------- the morning notification (shows on the lock screen) ----------
export const NOTIFY_KEY = 'astrology.horoscopeNotify';
export const NOTIFY_DEFAULTS = { enabled: false, hour: 8, title: '🌞 {name}, aapka aaj ka din', body: '{prediction}' };
const LOG_ID = new mongoose.Types.ObjectId('686f726f73636f7065000001'); // one send per person per day

/** Once a day, after the hour the admin chose, each user with a date of birth gets the prediction of their own rashi. */
export const notifyHoroscopes = async (now = new Date()) => {
  const cfg = { ...NOTIFY_DEFAULTS, ...(await Setting.findOne({ key: NOTIFY_KEY }).lean())?.value };
  const today = indiaNow(now);
  if (cfg.enabled !== true || today.hour < Number(cfg.hour)) return 0;
  const published = await Horoscope.find({ period: 'daily', publishDate: today.day }).lean();
  const texts = new Map(published.map((h) => [h.sign, h.content]));
  const textsHi = new Map(published.map((h) => [h.sign, h.contentHi || predictionFor(h.sign, now).textHi]));
  const words = [String(cfg.title || '').trim() || NOTIFY_DEFAULTS.title, String(cfg.body || '').trim() || NOTIFY_DEFAULTS.body];
  let wordsHi; // made only when somebody reads Hindi
  const done = new Set((await MessageLog.distinct('recipient', { message: LOG_ID, day: today.day })).map(String));
  let sent = 0;
  const people = (await Customer.find({ status: 'active' }).select('name dob birthTime').lean()).filter((c) => !done.has(String(c._id)));
  const readHindi = await hindiReaders(people.map((c) => c._id));
  for (const c of people) {
    const sign = moonSign(c.dob, c.birthTime);
    if (!sign || !texts.get(sign)) continue;
    if (readHindi.has(String(c._id)) && wordsHi === undefined) wordsHi = await inHindi(words, 60_000);
    const hindi = readHindi.has(String(c._id)) && Boolean(wordsHi);
    const first = String(c.name || '').trim().split(' ')[0];
    const [title, body] = hindi ? wordsHi : words;
    const fill = (s) => s.replaceAll('{name}', hindi ? `${first} जी`.trim() : first || 'ji').replaceAll('{rashi}', RASHI[sign][hindi ? 'hi' : 'hindi']).replaceAll('{emoji}', RASHI[sign].emoji).replaceAll('{prediction}', () => (hindi ? textsHi : texts).get(sign));
    let claim;
    try { claim = await MessageLog.create({ recipient: c._id, message: LOG_ID, day: today.day, slot: 0 }); } catch (e) { if (e.code === 11000) continue; throw e; }
    try {
      sent += await deliver([{ role: 'USER', id: c._id }], { title: fill(title), body: fill(body), own: true, type: 'daily', link: '/user/astrology', theme: 'cosmic', emoji: RASHI[sign].emoji });
    } catch (e) {
      await MessageLog.deleteOne({ _id: claim._id }); // try again on the next round
      console.error('horoscope notification failed:', e.message);
    }
  }
  return sent;
};

let running = false;
export const startHoroscopes = () => {
  const run = async () => {
    if (running) return;
    running = true;
    try { await fillHoroscopes(); await notifyHoroscopes(); } catch (e) { console.error('horoscope job failed:', e.message); } finally { running = false; }
  };
  run();
  setInterval(run, 5 * 60_000).unref();
};
