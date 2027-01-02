/**
 * New versions of the phone apps without a new APK. `npm run app:publish` (scripts/app-update.js) puts the app's code into the
 * database; the app asks here at every start and loads what is newer. The format is Expo's update protocol, version 1:
 * https://docs.expo.dev/technical-specs/expo-updates-1/
 */
import { gunzipSync } from 'zlib';
import express from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

const { Schema } = mongoose;
/** One published version. `runtime` names the APKs it fits: the ones with the same native parts. */
export const AppUpdate = mongoose.models.AppUpdate || mongoose.model('AppUpdate', new Schema({
  app: { type: String, required: true },
  platform: { type: String, default: 'android' },
  runtime: { type: String, required: true },
  note: { type: String, default: '' },
  updateId: { type: String, required: true },
  manifest: { type: String, required: true }, // JSON, sent to the phone as it is
  files: [String], // what it needs from AppFile
}, { timestamps: true }).index({ app: 1, platform: 1, runtime: 1, createdAt: -1 }));
/** The files of all versions, each once: _id is the sha256 of the content, the content is kept gzipped. */
export const AppFile = mongoose.models.AppFile || mongoose.model('AppFile', new Schema({ _id: String, type: { type: String }, size: Number, gz: Buffer }, { timestamps: true }));

// every start of every phone asks, so the answer is read from the database at most twice a minute
const latest = new Map();
const newest = async (app, platform, runtime) => {
  const key = `${app} ${platform} ${runtime}`;
  const kept = latest.get(key);
  if (kept && Date.now() - kept.at < 30_000) return kept.update;
  const update = await AppUpdate.findOne({ app, platform, runtime }).sort({ createdAt: -1 }).select('updateId manifest').lean();
  if (latest.size > 50) latest.clear();
  latest.set(key, { at: Date.now(), update });
  return update;
};

// the app's code is a few MB and wanted by every phone at about the same time: the last files stay in memory
const MAX_KEPT = 24 * 1024 * 1024;
const files = new Map(); // id → promise of { type, gz }
const sizes = new Map();
const readFile = (id) => {
  if (files.has(id)) return files.get(id);
  const wait = AppFile.findById(id).lean().then((f) => {
    if (!f) { files.delete(id); return null; }
    const file = { type: f.type, gz: Buffer.from(f.gz.buffer || f.gz) };
    sizes.set(id, file.gz.length);
    for (let sum = [...sizes.values()].reduce((a, b) => a + b, 0); sum > MAX_KEPT && sizes.size > 1;) { const [old, n] = sizes.entries().next().value; sizes.delete(old); files.delete(old); sum -= n; }
    return file;
  }).catch((e) => { files.delete(id); throw e; });
  files.set(id, wait);
  return wait;
};

const word = (x) => (/^[\w.-]{1,40}$/.test(String(x || '')) ? String(x) : '');
export const appUpdates = express.Router();
// phones behind one mobile network share an address, so this has its own, wide limit
appUpdates.use(rateLimit({ windowMs: 60_000, max: 1500, standardHeaders: true, legacyHeaders: false }));

appUpdates.get('/file/:id', async (req, res, next) => {
  try {
    const file = /^[0-9a-f]{64}$/.test(req.params.id) ? await readFile(req.params.id) : null;
    if (!file) return res.status(404).json({ success: false, message: 'Not found' });
    res.set({ 'Content-Type': file.type, 'Cache-Control': 'public, max-age=31536000, immutable', Vary: 'Accept-Encoding' });
    if (!/\bgzip\b/.test(req.headers['accept-encoding'] || '')) return res.end(gunzipSync(file.gz));
    res.set({ 'Content-Encoding': 'gzip', 'Content-Length': String(file.gz.length) });
    return res.end(file.gz);
  } catch (e) { return next(e); }
});

appUpdates.get('/:app', async (req, res, next) => {
  try {
    const [app, platform, runtime] = [req.params.app, req.headers['expo-platform'], req.headers['expo-runtime-version']].map(word);
    const update = app && platform && runtime ? await newest(app, platform, runtime) : null;
    res.set({ 'expo-protocol-version': '1', 'expo-sfv-version': '0', 'Cache-Control': 'private, max-age=0' });
    if (!update || update.updateId === String(req.headers['expo-current-update-id'] || '').toLowerCase()) return res.status(204).end(); // nothing new
    return res.type('application/json').end(update.manifest);
  } catch (e) { return next(e); }
});
