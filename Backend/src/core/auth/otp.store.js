/** One-time codes for login. Only a keyed hash is stored; a code works once, for ten minutes, with five tries. */
import mongoose from 'mongoose';
import { createHmac, randomInt } from 'node:crypto';
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

export const VALID_MINUTES = 10;
const WAIT_MS = 30 * 1000; // between two SMS to the same number
const HOUR = 3600 * 1000;
const MAX_PER_HOUR = 5;
const MAX_TRIES = 5;

const OtpCode = mongoose.model('OtpCode', new mongoose.Schema({
  _id: String, // role:phone
  hash: { type: String, required: true },
  tries: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
  sentAt: { type: Date, required: true },
  sent: { type: Number, default: 1 }, // SMS since `since`
  since: { type: Date, required: true },
  removeAt: { type: Date, required: true, index: { expires: 0 } }, // the database removes it after this moment
}, { versionKey: false }));

const idOf = (role, phone) => `${role}:${phone}`;
const hash = (id, code) => createHmac('sha256', config.jwtAccessSecret).update(`${id}:${code}`).digest('hex');
const wait = (ms) => new ApiError(429, ms > 90_000 ? `Too many OTP requests. Please try again after ${Math.ceil(ms / 60_000)} minutes.` : `Please wait ${Math.max(1, Math.ceil(ms / 1000))} seconds before asking for a new OTP.`);

/** Makes a new code for this number, or says how long to wait. The earlier code stops working. */
export const createCode = async (role, phone) => {
  const _id = idOf(role, phone);
  const now = Date.now();
  const old = await OtpCode.findById(_id).lean();
  if (old && now - old.sentAt < WAIT_MS) throw wait(WAIT_MS - (now - old.sentAt));
  const sameHour = old && now - old.since < HOUR;
  if (sameHour && old.sent >= MAX_PER_HOUR) throw wait(HOUR - (now - old.since));
  const code = String(randomInt(100000, 1000000));
  const next = {
    hash: hash(_id, code), tries: 0, sentAt: new Date(now), expiresAt: new Date(now + VALID_MINUTES * 60_000),
    sent: sameHour ? old.sent + 1 : 1, since: sameHour ? old.since : new Date(now), removeAt: new Date(now + HOUR),
  };
  // two taps at the same moment: only one of them sends an SMS
  if (old) {
    const r = await OtpCode.updateOne({ _id, sentAt: old.sentAt }, { $set: next });
    if (!r.matchedCount) throw wait(WAIT_MS);
  } else {
    try { await OtpCode.create({ _id, ...next }); } catch (e) { if (e.code === 11000) throw wait(WAIT_MS); throw e; }
  }
  return code;
};

/** The SMS did not go out: the person may ask again at once (it still counts towards the hourly limit). */
export const codeNotSent = (role, phone) => OtpCode.updateOne({ _id: idOf(role, phone) }, { $set: { sentAt: new Date(0), expiresAt: new Date(0) } });

/** Checks and uses up a code. The try is counted before the comparison, so many guesses at once do not get past the limit. */
export const useCode = async (role, phone, code) => {
  const _id = idOf(role, phone);
  const row = await OtpCode.findOneAndUpdate({ _id, expiresAt: { $gt: new Date() }, tries: { $lt: MAX_TRIES } }, { $inc: { tries: 1 } }, { new: true }).lean();
  if (!row) throw new ApiError(401, 'This OTP has expired. Please ask for a new one.');
  const right = hash(_id, String(code ?? '').trim());
  if (row.hash !== right) throw new ApiError(401, row.tries >= MAX_TRIES ? 'Incorrect OTP. Please ask for a new one.' : 'Incorrect OTP');
  const used = await OtpCode.updateOne({ _id, hash: right, expiresAt: { $gt: new Date() } }, { $set: { expiresAt: new Date(0) } });
  if (!used.modifiedCount) throw new ApiError(401, 'This OTP has expired. Please ask for a new one.');
};
