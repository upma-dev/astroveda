/**
 * One-time clean-up of older data. Without --apply it only counts what it would change.
 *   node scripts/secure-and-upload.js           (look)
 *   node scripts/secure-and-upload.js --apply   (change; take a database backup first)
 * 1. encrypts Aadhaar, PAN, account and UPI numbers
 * 2. encrypts identity documents and selfies (originals are moved to private/migrated-originals)
 * 3. with Cloudinary keys set: moves the public pictures and the encrypted files to Cloudinary
 */
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { encryptText, encryptBuffer } from '../src/core/secure/crypto.js';
import { savePrivate, ownerTag, putInCloud, PRIVATE_DIR } from '../src/core/secure/privateFiles.js';
import { cloudOn, toCloudinary, UPLOAD_DIR } from '../src/modules/uploads/upload.controller.js';
import { SELFIE_DIR } from '../src/modules/selfie/selfie.js';

const apply = process.argv.includes('--apply');
const ORIGINALS = path.resolve(PRIVATE_DIR, '../migrated-originals');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const NUMBERS = ['panNumber', 'aadhaarNumber', 'bankAccount', 'upi'];
const IMAGES = ['panImageUrl', 'aadhaarFrontUrl', 'aadhaarBackUrl', 'gstImageUrl', 'businessProofUrl', 'bankProofUrl'];
const count = { numbers: 0, documents: 0, selfies: 0, pictures: 0, encryptedFiles: 0, missing: 0 };
const originals = new Set();

const localFile = (url) => {
  const file = typeof url === 'string' && /^\/uploads\/[\w.-]+$/.test(url) ? path.join(UPLOAD_DIR, path.basename(url)) : null;
  if (!file || !MIME[path.extname(file).toLowerCase()]) return null;
  if (!fs.existsSync(file)) { count.missing += 1; return null; }
  return file;
};

/** Returns the new private name for a document that is still public, else the value unchanged. */
const seal = async (url, owner) => {
  const file = localFile(url);
  if (!file) return url;
  count.documents += 1;
  if (!apply) return url;
  originals.add(file);
  return savePrivate(await fs.promises.readFile(file), MIME[path.extname(file).toLowerCase()], owner);
};

await connectDB();
const db = mongoose.connection.db;

// 1 and 2: astrologers and vendors
for await (const a of db.collection('astrologers').find({})) {
  const set = {};
  const owner = ownerTag(a.phone);
  for (const f of NUMBERS) {
    const v = a.kyc?.[f];
    if (v && !v.startsWith('enc1:')) { count.numbers += 1; set[`kyc.${f}`] = apply ? encryptText(v) : v; }
  }
  for (const f of IMAGES) {
    const next = await seal(a.kyc?.[f], owner);
    if (next !== a.kyc?.[f]) set[`kyc.${f}`] = next;
  }
  for (const list of ['certifications', 'documents']) {
    for (const [i, d] of (a[list] || []).entries()) {
      const next = await seal(d.url, owner);
      if (next !== d.url) set[`${list}.${i}.url`] = next;
    }
  }
  if (apply && Object.keys(set).length) await db.collection('astrologers').updateOne({ _id: a._id }, { $set: set });
}

// selfies
for await (const s of db.collection('selfies').find({ file: { $not: /^enc:/ } })) {
  const file = path.join(SELFIE_DIR, path.basename(s.file || ''));
  if (!s.file || !fs.existsSync(file)) { count.missing += 1; continue; }
  count.selfies += 1;
  if (!apply) continue;
  const person = await db.collection(s.deliveryPartner ? 'deliverypartners' : 'astrologers').findOne({ _id: s.deliveryPartner || s.astrologer });
  const name = await savePrivate(await fs.promises.readFile(file), 'image/jpeg', ownerTag(person?.phone || ''));
  await db.collection('selfies').updateOne({ _id: s._id }, { $set: { file: name } });
  originals.add(file);
}

// 3: public pictures and the already encrypted files
if (!cloudOn()) console.log('Cloudinary keys are not set: pictures stay on this server.');
else {
  const moved = new Map();
  const walk = async (value) => {
    if (typeof value === 'string') {
      const file = localFile(value);
      if (!file) return value;
      if (!moved.has(value)) {
        count.pictures += 1;
        moved.set(value, apply ? await toCloudinary({ buffer: await fs.promises.readFile(file), mimetype: MIME[path.extname(file).toLowerCase()] }) : value);
      }
      return moved.get(value);
    }
    if (Array.isArray(value)) return Promise.all(value.map(walk));
    if (value && Object.getPrototypeOf(value) === Object.prototype) return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await walk(v)])));
    return value;
  };
  for (const { name } of await db.listCollections({ type: 'collection' }).toArray()) {
    for await (const doc of db.collection(name).find({})) {
      const set = {};
      for (const [k, v] of Object.entries(doc)) {
        if (k === '_id') continue;
        const next = await walk(v);
        if (JSON.stringify(next) !== JSON.stringify(v)) set[k] = next;
      }
      if (apply && Object.keys(set).length) await db.collection(name).updateOne({ _id: doc._id }, { $set: set });
    }
  }
  for (const file of fs.readdirSync(PRIVATE_DIR)) {
    count.encryptedFiles += 1;
    if (!apply) continue;
    await putInCloud(file, await fs.promises.readFile(path.join(PRIVATE_DIR, file)));
    fs.rmSync(path.join(PRIVATE_DIR, file));
  }
}

// identity originals leave the public folder, but are kept until you delete them yourself
if (originals.size) {
  fs.mkdirSync(ORIGINALS, { recursive: true });
  for (const file of originals) fs.renameSync(file, path.join(ORIGINALS, path.basename(file)));
}

console.log(apply ? 'Done:' : 'Would change (nothing was changed):', count);
await disconnectDB();
process.exit(0);
