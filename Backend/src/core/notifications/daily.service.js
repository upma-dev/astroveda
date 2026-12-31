/**
 * Delivers the admin's auto messages to the subscribers of the plans chosen on each message.
 * A log with a unique index guarantees nobody gets the same one twice for the same time.
 */
import mongoose from 'mongoose';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';
import { Subscription, SubscriptionPlan } from '../../modules/astrology/admin/models/subscription.model.js';
import { AutoMessage } from '../../modules/astrology/admin/models/autoMessage.model.js';
import { Horoscope } from '../../modules/astrology/admin/models/astroContent.model.js';
import { liveSubscriptionFilter } from '../services/entitlements.service.js';
import { deliver, politeName, withName, THEMES } from './broadcast.service.js';
import { moonSign, predictionFor } from '../../utils/jyotish.js';
import { dailyReport, dailyReportText } from '../../utils/dailyReport.js';
import { englishReaders } from '../settings/uiLanguage.js';
import { smartLife, smartLifeText } from '../../utils/smartLife.js';
import { RASHI, SHAYARI, QUOTES } from './daily.content.js';
import { dailySettings, ringOf } from './dailyMessage.config.js';

const SWEEP_MS = 5 * 60_000;

export const MessageLog = mongoose.model(
  'AutoMessageSend',
  new mongoose.Schema({ recipient: { type: mongoose.Schema.Types.ObjectId, required: true }, message: { type: mongoose.Schema.Types.ObjectId, required: true }, day: { type: String, required: true }, slot: { type: Number, required: true } }, { timestamps: true })
    .index({ recipient: 1, message: 1, day: 1, slot: 1 }, { unique: true })
);

/** Date, hour and day number in India, whatever time zone the server runs in. */
export const indiaNow = (now = new Date()) => {
  const d = new Date(now.getTime() + 5.5 * 3_600_000);
  return { day: d.toISOString().slice(0, 10), hour: d.getUTCHours(), minute: d.getUTCMinutes(), index: Math.floor(d.getTime() / 86_400_000) };
};

const seed = (s) => [...String(s)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const at = (list, n) => list[n % list.length];

/** What one person gets, or null when it cannot be made for them (a rashi message without a date of birth). */
export const compose = ({ message, turn, name = '', sign = null, horoscope = '', today, who, now = new Date() }) => {
  const first = String(name).trim().split(' ')[0];
  const hello = first ? `, ${first}` : '';
  // {prediction} is today's, calculated for the person's own rashi; without a rashi such a message cannot be made
  if (!sign && String(message.body || '').includes('{prediction}')) return null;
  const fill = (s) => s.replaceAll('{name}', first || 'ji').replaceAll('{rashi}', sign ? RASHI[sign].hindi : '').replaceAll('{prediction}', () => horoscope || predictionFor(sign, now).text);
  const n = turn + seed(who);
  const theme = (auto) => (THEMES.includes(message.theme) ? message.theme : at(auto, turn));

  // text the admin wrote wins over the ready-made one, under the admin's heading
  const blocks = String(message.body || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  if (blocks.length) {
    const look = { rashi: [['cosmic', 'ocean', 'sunrise'], sign ? RASHI[sign].emoji : '🔮'], shayari: [['shayari'], '🌹'], quote: [['lotus', 'sunrise', 'emerald'], '💫'] }[message.kind] || [['royal', 'lotus', 'festive'], '💌'];
    const own = withName({ title: message.title, body: at(blocks, turn) }, message.greet !== false);
    return { title: fill(own.title), body: fill(own.body), theme: theme(look[0]), emoji: look[1] };
  }
  if (message.kind === 'rashi') {
    if (!sign) return null;
    const r = RASHI[sign];
    return { title: `${r.emoji} ${r.hindi} rashi: aaj ka din`, body: `Namaste${hello}! 🌟\n\n${horoscope || predictionFor(sign, now).text}`, theme: theme(['cosmic', 'ocean', 'sunrise']), emoji: r.emoji };
  }
  if (message.kind === 'shayari') return { title: `🌹 Aaj ki shayari${hello}`, body: at(SHAYARI, n), theme: theme(['shayari']), emoji: '🌹' };
  if (message.kind === 'quote') return { title: `💫 Aaj ka vichaar${hello}`, body: at(QUOTES, n), theme: theme(['lotus', 'sunrise', 'emerald']), emoji: '💫' };
  return null; // an own message with no text
};

/** The latest of the message's times that has already passed today (0 or 1), or null. */
const dueSlot = (m, hour) => {
  let slot = null;
  const times = [m.hour, m.hour2];
  for (const i of [0, 1]) if (times[i] !== null && times[i] !== undefined && hour >= times[i] && (slot === null || times[i] > times[slot])) slot = i;
  return slot;
};

/** Running subscriptions of these plans, one per person, with the person's details. */
const holders = async (planIds) => {
  const subs = await Subscription.find({ ...liveSubscriptionFilter(), plan: { $in: planIds } }).select('audience customer astrologer startsAt').sort({ startsAt: 1 }).lean();
  const byPerson = new Map(subs.map((s) => [String(s.audience === 'user' ? s.customer : s.astrologer), s]));
  const ids = [...byPerson.keys()];
  const [customers, astrologers] = await Promise.all([
    Customer.find({ _id: { $in: ids }, status: 'active' }).select('name dob birthTime').lean(),
    Astrologer.find({ _id: { $in: ids }, status: 'approved' }).select('name').lean(),
  ]);
  return [...customers.map((p) => ({ ...p, role: 'USER' })), ...astrologers.map((p) => ({ ...p, role: 'VENDOR' }))]
    .map((profile) => ({ profile, since: byPerson.get(String(profile._id)).startsAt }));
};

/**
 * Sends what is due now. `messageId` with `force` is the admin's "Send now": it goes at once, though never twice a day
 * that way. Returns how many went out.
 */
export const sendDue = async (now = new Date(), { messageId, force = false } = {}) => {
  const today = indiaNow(now);
  const messages = await AutoMessage.find({ active: true, ...(messageId ? { _id: messageId } : {}) }).lean();
  if (!messages.length) return 0;
  const cfg = await dailySettings(); // the admin's own recording is kept there
  const horoscopes = new Map((await Horoscope.find({ period: 'daily', publishDate: today.day }).lean()).map((h) => [h.sign, h.content]));

  let sent = 0;
  for (const m of messages) {
    for (const { profile, since } of await holders(m.plans)) {
      const key = { recipient: profile._id, message: m._id };
      let slot = 2; // "send now"
      if (!force && m.when === 'start') {
        // once only, and only for plans that started after the message was written
        if (since < m.createdAt || (await MessageLog.exists(key))) continue;
        slot = 0;
      } else if (!force) {
        // counted from the day the plan started, so the first one comes that same day
        if ((today.index - indiaNow(new Date(since)).index) % Math.max(1, m.everyDays) !== 0) continue;
        slot = dueSlot(m, today.hour);
        if (slot === null) continue;
      }
      const sign = profile.role === 'USER' ? moonSign(profile.dob, profile.birthTime) : null;
      if (m.rashis?.length && !m.rashis.includes(sign)) continue;
      const content = compose({ message: m, turn: await MessageLog.countDocuments(key), name: profile.name, sign, horoscope: horoscopes.get(sign), today, who: profile._id, now });
      if (!content) continue;
      let claim;
      try {
        claim = await MessageLog.create({ ...key, day: today.day, slot });
      } catch (e) {
        if (e.code === 11000) continue;
        throw e;
      }
      try {
        sent += await deliver([{ role: profile.role, id: profile._id }], { ...content, ...ringOf(m.ring, cfg), stay: m.stay === true, type: 'daily', link: profile.role === 'USER' ? '/user/astrology' : '' });
      } catch (e) {
        await MessageLog.deleteOne({ _id: claim._id }); // try again on the next round
        console.error('auto message failed:', e.message);
      }
    }
  }
  return sent;
};

// ---------- the "Daily Horoscope" and "Smart Life" perks ----------
const REPORT_LOG = new mongoose.Types.ObjectId('6461696c795f686f726f0001'); // one send per person per day
// Bhagya Darshan's video until the admin uploads another in the plan (the same as SMART_VIDEO in the app's PlanViewer.jsx)
const SMART_VIDEO = '/ai/plan-video.mp4';
const REPORT_LINK = '/user/plans'; // only the daily horoscope is a 'daily' message with this link

/** Running subscriptions with one of the two perks, and the ids of the customers who have Smart Life. `filter`: only these. */
const reportSubs = async (filter = {}) => {
  const subs = await Subscription.find({ ...liveSubscriptionFilter(), audience: 'user', 'features.key': { $in: ['daily_horoscope', 'smart_life'] }, ...filter }).select('customer plan features.key').lean();
  return { subs, smart: new Set(subs.filter((s) => s.features.some((f) => f.key === 'smart_life')).map((s) => String(s.customer))) };
};

/** The video behind each customer's message, by customer id: that of the plan the message is for, as in the app. */
const videosFor = async ({ subs, smart }) => {
  const plans = await SubscriptionPlan.find({ _id: { $in: subs.map((s) => s.plan) }, videoUrl: { $nin: ['', null] } }).select('videoUrl').lean();
  const urls = new Map(plans.map((p) => [String(p._id), p.videoUrl]));
  const videos = new Map();
  for (const s of subs) {
    const id = String(s.customer);
    // someone with both plans gets the Bhagya Darshan message, so its video too
    if (smart.has(id) && !s.features.some((f) => f.key === 'smart_life')) continue;
    const url = urls.get(String(s.plan)) || (smart.has(id) ? SMART_VIDEO : '');
    if (url && (!videos.has(id) || videos.get(id) === SMART_VIDEO)) videos.set(id, url);
  }
  return videos;
};

/** Gives the daily horoscopes in a customer's notifications that were sent without a video the one of their plan now. */
export const addVideos = async (customer, items) => {
  const bare = items.filter((n) => n.type === 'daily' && n.link === REPORT_LINK && !n.videoUrl);
  if (!bare.length) return;
  const url = (await videosFor(await reportSubs({ customer }))).get(String(customer)) || '';
  for (const n of bare) n.videoUrl = url;
};

/** Today's five-part horoscope of one customer, with the Smart Life parts when `smart`; null without a date of birth.
 * In English for the app (its page translator does the other languages); notifications ask for the person's own. */
export const reportFor = async (customer, now = new Date(), smart = false, english = true) => {
  const sign = moonSign(customer?.dob, customer?.birthTime);
  if (!sign) return null;
  const { day } = indiaNow(now);
  const own = await Horoscope.findOne({ sign, period: 'daily', publishDate: day }).select('content contentEn').lean();
  return { ...dailyReport({ sign, day, written: english ? own?.contentEn : own?.content, english }), smart: smart ? smartLife({ sign, day, english }) : null };
};

/** The heading and the plain line above the report. What the admin wrote wins; otherwise it follows the person's language. */
export const dailyWords = (cfg, { person, sign, day, english }) => {
  const who = politeName(person);
  const date = new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const fill = (s) => s.replaceAll('{name}', who || 'ji').replaceAll('{date}', date).replaceAll('{rashi}', english ? sign : RASHI[sign].hindi);
  const title = english ? (who ? `${who}: your day today` : 'Your day today') : (who ? `${who}, aapka aaj ka din` : 'Aapka aaj ka din');
  const line = english ? `Namaste${who ? ` ${who}` : ''}, here is your horoscope for today, ${date}.` : `Namaste${who ? ` ${who}` : ''}, yeh aapka aaj (${date}) ka rashifal hai.`;
  // the automatic title and line both have the name; only when both are the admin's own can it be missing
  const text = cfg.title && cfg.text ? withName({ title: cfg.title, body: cfg.text }, cfg.greet).body : cfg.text;
  return { title: cfg.title ? fill(cfg.title) : `${cfg.emoji} ${title}`, line: text ? fill(text) : line };
};

/** Once a day at the admin's time, and only then, to everyone whose plan has one of the perks (a plan bought later in the day starts the next day; the app shows the report at once). Smart Life holders get one message with everything. */
export const sendDailyReports = async (now = new Date()) => {
  const cfg = await dailySettings();
  const today = indiaNow(now);
  const [h, m] = cfg.time.split(':').map(Number);
  const late = today.hour * 60 + today.minute - (h * 60 + m);
  if (!cfg.enabled || late < 0 || late >= cfg.lateHours * 60) return 0;
  const { subs, smart } = await reportSubs();
  // logged apart (slot 1), so someone who moves up to Smart Life in these hours still gets the fuller message
  const [gotDaily, gotSmart] = await Promise.all([0, 1].map(async (slot) => new Set((await MessageLog.distinct('recipient', { message: REPORT_LOG, day: today.day, slot })).map(String))));
  const due = [...new Set(subs.map((s) => String(s.customer)))].filter((id) => !gotSmart.has(id) && (smart.has(id) || !gotDaily.has(id)));
  if (!due.length) return 0;
  const inEnglish = await englishReaders(due);
  const videos = await videosFor({ subs, smart });
  let sent = 0;
  for (const c of await Customer.find({ _id: { $in: due }, status: 'active' }).select('name gender dob birthTime').lean()) {
    const full = smart.has(String(c._id));
    const english = inEnglish.has(String(c._id));
    const report = await reportFor(c, now, full, english);
    if (!report) continue; // sent once the date of birth is filled in
    let claim;
    try { claim = await MessageLog.create({ recipient: c._id, message: REPORT_LOG, day: today.day, slot: full ? 1 : 0 }); } catch (e) { if (e.code === 11000) continue; throw e; }
    try {
      const { title, line } = dailyWords(cfg, { person: c, sign: report.sign, day: today.day, english });
      const body = [line, dailyReportText(report, english), ...(report.smart ? [smartLifeText(report.smart, english)] : [])].join('\n\n');
      sent += await deliver([{ role: 'USER', id: c._id }], { title, body, type: 'daily', link: REPORT_LINK, theme: cfg.theme, emoji: cfg.emoji, videoUrl: videos.get(String(c._id)) || '', ...ringOf(cfg.ring, cfg), stay: cfg.stay });
    } catch (e) {
      await MessageLog.deleteOne({ _id: claim._id }); // try again on the next round
      console.error('daily horoscope failed:', e.message);
    }
  }
  return sent;
};

let reporting = false;
const sweepReports = async () => {
  if (reporting) return;
  reporting = true;
  try { await sendDailyReports(); } catch (e) { console.error('daily report sweep failed:', e.message); } finally { reporting = false; }
};

let running = false;
export const sweepMessages = async () => {
  if (running) return;
  running = true;
  try {
    await sendDue();
  } catch (e) {
    console.error('message sweep failed:', e.message);
  } finally {
    running = false;
  }
};

let timer = null;
export const startDailyMessages = () => {
  if (timer) return;
  timer = setInterval(sweepMessages, SWEEP_MS);
  timer.unref();
  sweepMessages();
  // looked at every minute, so it goes at the very minute the admin chose
  setInterval(sweepReports, 60_000).unref();
  sweepReports();
};
