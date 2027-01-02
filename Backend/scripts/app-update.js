/**
 * Sends a new version of a phone app to everyone who has it installed, without a new APK. Run in Backend/:
 *   npm run app:publish -- user "what is new"     packs the app's code and publishes it
 *   npm run app:list -- user                      the published versions
 *   npm run app:back -- user                      publishes the version before the newest once more (when something is wrong)
 *   npm run app:native -- user                    after building an APK: remembers which native parts are in it
 * A change of native parts (a new native package, a permission, the icon, the app's name, Firebase) still needs a new APK: this is checked.
 * The apps' project folder: MOBILE_DIR, or "<this project> Mobile" next to it.
 */
import { spawnSync } from 'child_process';
import { createHash, randomUUID } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { gzipSync } from 'zlib';
import { AppFile, AppUpdate } from '../src/core/system/appUpdates.js';

const KEEP = 5; // versions kept for each kind of APK
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MOBILE = process.env.MOBILE_DIR || `${ROOT} Mobile`;
const sha = (data, as) => createHash('sha256').update(data).digest(as);
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', ttf: 'font/ttf', otf: 'font/otf', wav: 'audio/wav', mp3: 'audio/mpeg', mp4: 'video/mp4', json: 'application/json', xml: 'application/xml' };

/** Changes when something changes that only an APK can bring: packages with Android code, and the settings in app.json. */
export const nativeParts = (appDir, mobile = MOBILE) => {
  const { version, extra, updates, ...expo } = json(path.join(appDir, 'app.json')).expo;
  const { versionCode, ...android } = expo.android || {};
  const packages = json(path.join(mobile, 'package-lock.json')).packages;
  const wanted = new Set(); // everything the app uses, also through other packages
  const add = (name, from) => {
    for (let at = from; ; at = at.includes('/node_modules/') ? at.slice(0, at.lastIndexOf('/node_modules/')) : '') {
      const key = `${at ? `${at}/` : ''}node_modules/${name}`;
      const p = packages[key];
      if (p) { const real = p.link ? p.resolved : key; if (wanted.has(real)) return; wanted.add(real); const q = packages[real] || {}; Object.keys({ ...q.dependencies, ...q.peerDependencies }).forEach((n) => add(n, real)); return; }
      if (!at) return;
    }
  };
  Object.keys(json(path.join(appDir, 'package.json')).dependencies).forEach((n) => add(n, path.relative(mobile, appDir).replaceAll('\\', '/')));
  const native = [...wanted].filter((k) => ['android', 'ReactAndroid', 'expo-module.config.json'].some((f) => fs.existsSync(path.join(mobile, k, f)))).sort().map((k) => `${k}@${packages[k].version}`);
  const firebase = path.join(appDir, 'google-services.json');
  return { packages: native, settings: sha(JSON.stringify({ ...expo, android, updates: updates?.url }) + (fs.existsSync(firebase) ? fs.readFileSync(firebase) : ''), 'hex').slice(0, 16) };
};
const nativeChanges = (was, is) => [
  ...is.packages.filter((p) => !was.packages.includes(p)).map((p) => `new or changed: ${p}`),
  ...was.packages.filter((p) => !is.packages.includes(p)).map((p) => `gone or changed: ${p}`),
  ...(was.settings === is.settings ? [] : ['the settings in app.json (or google-services.json)']),
];

/** Turns Expo's export folder into the manifest the phone reads, and the files it needs. */
export const readExport = (dir, { runtime, expoClient, platform = 'android', now = new Date() }) => {
  const meta = json(path.join(dir, 'metadata.json')).fileMetadata[platform];
  const files = new Map();
  const take = (file, type) => {
    const data = fs.readFileSync(path.join(dir, file));
    const id = sha(data, 'hex');
    if (!files.has(id)) files.set(id, { _id: id, type, size: data.length, gz: gzipSync(data, { level: 9 }) });
    // the key is the md5 of the content: by it the phone knows the pictures and fonts that are in the APK already
    return { key: createHash('md5').update(data).digest('hex'), hash: sha(data, 'base64url'), contentType: type, url: `/api/v1/app-updates/file/${id}` };
  };
  const launchAsset = take(meta.bundle, 'application/javascript');
  const seen = new Set();
  const assets = meta.assets.map((a) => ({ ...take(a.path, TYPES[a.ext] || 'application/octet-stream'), fileExtension: `.${a.ext}` })).filter((a) => !seen.has(a.key) && seen.add(a.key));
  return { manifest: { id: randomUUID(), createdAt: now.toISOString(), runtimeVersion: runtime, launchAsset, assets, metadata: {}, extra: { expoClient, eas: expoClient?.extra?.eas } }, files: [...files.values()] };
};

/** Saves a version and removes the oldest ones with the files nobody needs any more. */
export const save = async ({ app, runtime, note, manifest, files }) => {
  const have = new Set((await AppFile.find({ _id: { $in: files.map((f) => f._id) } }).select('_id').lean()).map((f) => f._id));
  const fresh = files.filter((f) => !have.has(f._id));
  for (const f of fresh) {
    if (f.gz.length > 15.5 * 1024 * 1024) throw new Error(`A file is too big to publish (${Math.round(f.gz.length / 1e6)} MB).`);
    await AppFile.create(f);
  }
  await AppUpdate.create({ app, runtime, note, updateId: manifest.id, manifest: JSON.stringify(manifest), files: files.map((f) => f._id) }); // last: a phone never sees a version whose files are not there yet
  const old = await AppUpdate.find({ app, runtime }).sort({ createdAt: -1 }).skip(KEEP).select('_id').lean();
  await AppUpdate.deleteMany({ _id: { $in: old.map((o) => o._id) } });
  const used = await AppUpdate.distinct('files');
  await AppFile.deleteMany({ _id: { $nin: used }, createdAt: { $lt: new Date(Date.now() - 3_600_000) } }); // not the files of a version that is being saved right now
  return fresh.reduce((n, f) => n + f.gz.length, 0);
};
/** A phone only goes forward, so the earlier version is published again under a new number. */
export const goBack = async (app, runtime) => {
  const [, before] = await AppUpdate.find({ app, runtime }).sort({ createdAt: -1 }).limit(2).lean();
  if (!before) throw new Error('There is no earlier version to go back to.');
  const manifest = { ...JSON.parse(before.manifest), id: randomUUID(), createdAt: new Date().toISOString() };
  await AppUpdate.create({ app, runtime, note: `back to: ${before.note || before.updateId}`, updateId: manifest.id, manifest: JSON.stringify(manifest), files: before.files });
  return before;
};

const main = async ([what, app = 'user', note = '']) => {
  const appDir = path.join(MOBILE, 'apps', app);
  if (!/^[a-z]+$/.test(app) || !fs.existsSync(path.join(appDir, 'app.json'))) throw new Error(`No app "${app}" in ${MOBILE}`);
  const expo = json(path.join(appDir, 'app.json')).expo;
  const runtime = expo.runtimeVersion;
  if (!runtime || !expo.updates?.url) throw new Error(`The app "${app}" is not set up for updates (runtimeVersion and updates.url in its app.json).`);
  const noted = path.join(appDir, 'native.json');
  if (what === 'native') { fs.writeFileSync(noted, `${JSON.stringify({ runtime, ...nativeParts(appDir) }, null, 1)}\n`); return console.log(`Remembered the native parts of "${runtime}".`); }

  let ready;
  if (what === 'publish') {
    if (!fs.existsSync(noted)) throw new Error(`First build an APK, then run: npm run app:native -- ${app}`);
    const was = json(noted);
    const changes = was.runtime === runtime ? nativeChanges(was, nativeParts(appDir)) : [`runtimeVersion is ${runtime}, the APK has ${was.runtime}`];
    if (changes.length) throw new Error(`This change needs a new APK, nothing was published:\n  ${changes.slice(0, 15).join('\n  ')}`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-update-'));
    try {
      const run = (args, more) => { const r = spawnSync(`npx expo ${args}`, { cwd: appDir, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...more }); if (r.status !== 0) throw new Error(`expo ${args.split(' ')[0]} failed:\n${String(r.stderr || '').slice(-2000)}`); return r.stdout; };
      const config = run('config --type public --json');
      console.log('Packing the app…');
      run(`export --platform android --max-workers 2 --output-dir "${dir}"`);
      ready = readExport(dir, { runtime, expoClient: JSON.parse(config.slice(config.indexOf('{'))) });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  await connectDB();
  try {
    if (what === 'publish') { const sent = await save({ app, runtime, note, ...ready }); console.log(`Published ${ready.manifest.id} for ${app} (${runtime}), ${(sent / 1e6).toFixed(1)} MB new. Phones load it at their next start.`); }
    else if (what === 'back') { const b = await goBack(app, runtime); console.log(`Published again: "${b.note}" of ${b.createdAt.toISOString()}`); }
    else if (what === 'list') { const all = await AppUpdate.find({ app }).sort({ createdAt: -1 }).select('runtime note createdAt updateId').lean(); console.log(all.map((u) => `${u.createdAt.toISOString()}  ${u.runtime}  ${u.updateId}  ${u.note}`).join('\n') || 'Nothing published yet.'); }
    else throw new Error('Use publish, list, back or native.');
  } finally { await disconnectDB(); }
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
