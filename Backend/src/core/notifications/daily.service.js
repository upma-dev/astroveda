/**
 * Delivers the admin's auto messages to the subscribers of the plans chosen on each message.
 * A log with a unique index guarantees nobody gets the same one twice for the same time.
 */
import mongoose from 'mongoose';
import { Customer } from '../../modules/astrology/admin/models/customer.model.js';
import { Astrologer } from '../../modules/astrology/admin/models/astrologer.model.js';
import { Subscription } from '../../modules/astrology/admin/models/subscription.model.js';
import { AutoMessage } from '../../modules/astrology/admin/models/autoMessage.model.js';
import { Horoscope } from '../../modules/astrology/admin/models/astroContent.model.js';
import { liveSubscriptionFilter } from '../services/entitlements.service.js';
import { deliver, THEMES } from './broadcast.service.js';
import { moonSign, predictionFor } from '../../utils/jyotish.js';
import { dailyReport, dailyReportText } from '../../utils/dailyReport.js';
import { englishReaders } from '../settings/uiLanguage.js';
import { smartLife, smartLifeText } from '../../utils/smartLife.js';
import { RASHI, SHAYARI, QUOTES } from './daily.content.js';

const SWEEP_MS = 5 * 60_000;

export const MessageLog = mongoose.model(
  'AutoMessageSend',
  new mongoose.Schema({ recipient: { type: mongoose.Schema.Types.ObjectId, required: true }, message: { type: mongoose.Schema.Types.ObjectId, required: true }, day: { type: String, required: true }, slot: { type: Number, required: true } }, { timestamps: true })
    .index({ recipient: 1, message: 1, day: 1, slot: 1 }, { unique: true })
);

/** Date, hour and day number in India, whatever time zone the server runs in. */
export const indiaNow = (now = new Date()) => {
  const d = new Date(now.getTime() + 5.5 * 3_600_000);
  return { day: d.toISOString().slice(0, 10), hour: d.getUTCHours(), index: Math.floor(d.getTime() / 86_400_000) };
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
    return { title: fill(message.title), body: fill(at(blocks, turn)), theme: theme(look[0]), emoji: look[1] };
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
        sent += await deliver([{ role: profile.role, id: profile._id }], { ...content, type: 'daily', link: profile.role === 'USER' ? '/user/astrology' : '' });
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
const REPORT_HOUR = 7; // India time

/** Today's five-part horoscope of one customer, with the Smart Life parts when `smart`; null without a date of birth.
 * In English for the app (its page translator does the other languages); notifications ask for the person's own. */
export const reportFor = async (customer, now = new Date(), smart = false, english = true) => {
  const sign = moonSign(customer?.dob, customer?.birthTime);
  if (!sign) return null;
  const { day } = indiaNow(now);
  const own = await Horoscope.findOne({ sign, period: 'daily', publishDate: day }).select('content contentEn').lean();
  return { ...dailyReport({ sign, day, written: english ? own?.contentEn : own?.content, english }), smart: smart ? smartLife({ sign, day, english }) : null };
};

/** Every morning to everyone whose plan has one of the perks; on the day it was bought, at once. Smart Life holders get one message with everything. */
export const sendDailyReports = async (now = new Date()) => {
  const today = indiaNow(now);
  const subs = await Subscription.find({ ...liveSubscriptionFilter(), audience: 'user', 'features.key': { $in: ['daily_horoscope', 'smart_life'] } }).select('customer startsAt features.key').lean();
  const due = subs.filter((s) => today.hour >= REPORT_HOUR || indiaNow(new Date(s.startsAt)).day === today.day).map((s) => s.customer);
  if (!due.length) return 0;
  const smart = new Set(subs.filter((s) => s.features.some((f) => f.key === 'smart_life')).map((s) => String(s.customer)));
  // logged apart (slot 1), so someone who moves up to Smart Life during the day gets the fuller message that same day
  const [gotDaily, gotSmart] = await Promise.all([0, 1].map(async (slot) => new Set((await MessageLog.distinct('recipient', { message: REPORT_LOG, day: today.day, slot })).map(String))));
  const inEnglish = await englishReaders(due);
  let sent = 0;
  for (const c of await Customer.find({ _id: { $in: due }, status: 'active' }).select('name dob birthTime').lean()) {
    const full = smart.has(String(c._id));
    if (gotSmart.has(String(c._id)) || (!full && gotDaily.has(String(c._id)))) continue;
    const english = inEnglish.has(String(c._id));
    const report = await reportFor(c, now, full, english);
    if (!report) continue; // sent once the date of birth is filled in
    let claim;
    try { claim = await MessageLog.create({ recipient: c._id, message: REPORT_LOG, day: today.day, slot: full ? 1 : 0 }); } catch (e) { if (e.code === 11000) continue; throw e; }
    try {
      const { emoji, hindi } = RASHI[report.sign];
      sent += await deliver([{ role: 'USER', id: c._id }], { title: english ? `${emoji} ${report.sign}: your day today` : `${emoji} ${String(c.name || '').trim().split(' ')[0]} ji, ${hindi} rashi ka aaj ka din`.replace(/ {2}ji,/, ''), body: [dailyReportText(report, english), ...(report.smart ? [smartLifeText(report.smart, english)] : [])].join('\n\n'), type: 'daily', link: '/user/plans', theme: 'cosmic', emoji });
    } catch (e) {
      await MessageLog.deleteOne({ _id: claim._id }); // try again on the next round
      console.error('daily horoscope failed:', e.message);
    }
  }
  return sent;
};

let running = false;
export const sweepMessages = async () => {
  if (running) return;
  running = true;
  try {
    await sendDailyReports();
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
};
