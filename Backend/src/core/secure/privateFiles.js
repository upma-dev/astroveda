/**
 * Identity documents and selfies. Each file is encrypted on this server first; only the encrypted bytes are stored
 * (Cloudinary when its keys are set, else private/documents). The record keeps a name like "enc:<owner>.<random>.jpg".
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { config } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { encryptBuffer, decryptBuffer } from './crypto.js';
import { cloudOn, cloudUpload, receiveImage } from '../../modules/uploads/upload.controller.js';
import { sendResponse } from '../../utils/response.js';

export const PRIVATE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../private/documents');
fs.mkdirSync(PRIVATE_DIR, { recursive: true });

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
export const PRIVATE_NAME = /^enc:[a-f0-9]{16}\.[a-f0-9]{32}\.(jpg|png|webp)$/;

/** Who a file belongs to, without writing the phone number into the file name. */
export const ownerTag = (phone) => crypto.createHash('sha256').update(`owner:${phone}`).digest('hex').slice(0, 16);

// no dots: Cloudinary reads anything after one as a file type and refuses types it does not know
export const publicId = (file) => `${config.cloudinary.folder}/private/${file.replace(/\./g, '_')}`;

/** Sends already encrypted bytes to Cloudinary. */
export const putInCloud = (file, sealed) => cloudUpload({ buffer: sealed, type: 'application/octet-stream', filename: 'sealed', kind: 'raw', params: { public_id: publicId(file) } });

export const savePrivate = async (buffer, mime, owner) => {
  const file = `${owner}.${crypto.randomBytes(16).toString('hex')}.${EXT[mime]}`;
  const sealed = encryptBuffer(buffer);
  if (cloudOn()) await putInCloud(file, sealed);
  else await fs.promises.writeFile(path.join(PRIVATE_DIR, file), sealed);
  return `enc:${file}`;
};

export const readPrivate = async (name) => {
  if (!PRIVATE_NAME.test(name)) throw new ApiError(404, 'File not found');
  const file = name.slice(4);
  let sealed = await fs.promises.readFile(path.join(PRIVATE_DIR, file)).catch(() => null);
  if (!sealed && config.cloudinary.cloudName) {
    const res = await fetch(`https://res.cloudinary.com/${config.cloudinary.cloudName}/raw/upload/${publicId(file)}`, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) sealed = Buffer.from(await res.arrayBuffer());
  }
  if (!sealed) throw new ApiError(404, 'File not found');
  return { buffer: decryptBuffer(sealed), mime: MIME[file.split('.').pop()] };
};

export const sendPrivate = async (res, name) => {
  const { buffer, mime } = await readPrivate(name);
  res.set({ 'Cache-Control': 'private, no-store', 'Content-Type': mime });
  res.send(buffer);
};

/** POST a document: `ownerOf(req)` gives the phone number of the person it belongs to. */
export const uploadPrivate = (ownerOf) => [
  receiveImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose an image to upload');
    sendResponse(res, 201, 'Uploaded', { url: await savePrivate(req.file.buffer, req.file.mimetype, ownerTag(await ownerOf(req))) });
  }),
];

/** GET a document. Without `ownerOf` (the admin) every file opens; a partner opens only their own. */
export const viewPrivate = (ownerOf) => asyncHandler(async (req, res) => {
  const name = `enc:${req.params.name}`;
  if (ownerOf && !req.params.name.startsWith(`${ownerTag(await ownerOf(req))}.`)) throw new ApiError(404, 'File not found');
  await sendPrivate(res, name);
});
