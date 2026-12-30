import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { ApiError } from '../../utils/ApiError.js';
import { sendResponse } from '../../utils/response.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { config } from '../../config/env.js';

export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Extension comes from the verified mime type, never from the client's filename.
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed'))),
});

export const cloudOn = () => Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);

/** Is this a picture that was uploaded here? Stops people from saving links to other websites. */
export const isOwnImage = (url) =>
  typeof url === 'string' && (/^\/uploads\/[\w-]+\.(jpg|png|webp)$/.test(url) || (Boolean(config.cloudinary.cloudName) && url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/`)));

/** Signed upload. `kind` is 'image' for pictures and 'raw' for encrypted bytes. */
export const cloudUpload = async ({ buffer, type, filename, kind = 'image', params = {} }) => {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  const signed = { ...params, timestamp: Math.floor(Date.now() / 1000) };
  // Cloudinary's signature: the parameters in alphabetical order, followed by the secret
  const signature = crypto.createHash('sha1').update(`${Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join('&')}${apiSecret}`).digest('hex');
  const form = new FormData();
  form.append('file', new Blob([buffer], { type }), filename);
  for (const [k, v] of Object.entries({ ...signed, api_key: apiKey, signature })) form.append(k, String(v));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`, { method: 'POST', body: form, signal: AbortSignal.timeout(30_000) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data?.secure_url) {
    console.error('Cloudinary upload failed:', data?.error?.message || res?.status || 'no answer');
    throw new ApiError(502, 'The file could not be uploaded. Please try again.');
  }
  return data.secure_url;
};

export const toCloudinary = (file) => cloudUpload({ buffer: file.buffer, type: file.mimetype, filename: `image${EXT[file.mimetype]}`, params: { folder: config.cloudinary.folder } });

const toDisk = async (file) => {
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${EXT[file.mimetype]}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
};

/**
 * UPLOAD_PRIMARY=disk keeps pictures on this server (VPS) and uses Cloudinary only when writing the file fails.
 * Otherwise (a host whose disk is wiped on every deploy) Cloudinary is used whenever it is set up.
 */
export const storeImage = async (file) => {
  if (process.env.UPLOAD_PRIMARY !== 'disk') return (cloudOn() ? toCloudinary : toDisk)(file);
  try {
    return await toDisk(file);
  } catch (e) {
    if (!cloudOn()) throw e;
    console.error('disk upload failed, using Cloudinary:', e.message);
    return toCloudinary(file);
  }
};

// the type a browser sends is only a claim: the first bytes of the file say what it really is
const looksLikeImage = (b) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) // JPEG
  || b.subarray(0, 4).toString('hex') === '89504e47' // PNG
  || (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP');

/** Reads the multipart field "file" into memory. */
export function receiveImage(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Image must be 3 MB or smaller'));
    if (!err && req.file && !looksLikeImage(req.file.buffer)) return next(new ApiError(400, 'Only JPG, PNG or WebP images are allowed'));
    next(err);
  });
}

/** POST multipart field "file" -> { url } (a Cloudinary address, or /uploads/<name> without Cloudinary keys) */
export const uploadImage = [
  receiveImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose an image to upload');
    sendResponse(res, 201, 'Uploaded', { url: await storeImage(req.file) });
  }),
];

// ---------- a short recording: the ring of the daily message ----------
const AUDIO = { 'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav', 'audio/ogg': '.ogg', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a' };
const BAD_AUDIO = 'Only MP3, WAV, OGG or M4A recordings are allowed';
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (AUDIO[file.mimetype] ? cb(null, true) : cb(new ApiError(400, BAD_AUDIO))),
}).single('file');
const looksLikeAudio = (b) => b.subarray(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) // MP3
  || (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WAVE')
  || b.subarray(0, 4).toString() === 'OggS' || b.subarray(4, 8).toString() === 'ftyp';

export const isOwnAudio = (url) =>
  typeof url === 'string' && (/^\/uploads\/[\w-]+\.(mp3|wav|ogg|m4a)$/.test(url) || (Boolean(config.cloudinary.cloudName) && url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/video/upload/`)));

/** Keeps a recording or a video: on this server's disk, or in Cloudinary (which has both under "video"). Returns its address. */
const storeMedia = async (file, ext) => {
  if (process.env.UPLOAD_PRIMARY !== 'disk' && cloudOn()) return cloudUpload({ buffer: file.buffer, type: file.mimetype, filename: `media${ext}`, kind: 'video', params: { folder: config.cloudinary.folder } });
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
};

/** POST multipart field "file" -> { url } */
export const uploadAudio = [
  (req, res, next) => audioUpload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'The recording must be 2 MB or smaller'));
    if (!err && req.file && !looksLikeAudio(req.file.buffer)) return next(new ApiError(400, BAD_AUDIO));
    next(err);
  }),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose a recording to upload');
    sendResponse(res, 201, 'Uploaded', { url: await storeMedia(req.file, AUDIO[req.file.mimetype]) });
  }),
];

// ---------- a short video: what plays behind the daily content of a plan ----------
const VIDEO = { 'video/mp4': '.mp4', 'video/webm': '.webm' };
const BAD_VIDEO = 'Only MP4 or WebM videos are allowed';
const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // the web server lets 6 MB through
  fileFilter: (_req, file, cb) => (VIDEO[file.mimetype] ? cb(null, true) : cb(new ApiError(400, BAD_VIDEO))),
}).single('file');
const looksLikeVideo = (b) => b.subarray(4, 8).toString() === 'ftyp' || b.subarray(0, 4).toString('hex') === '1a45dfa3';

export const isOwnVideo = (url) =>
  typeof url === 'string' && (/^\/uploads\/[\w-]+\.(mp4|webm)$/.test(url) || (Boolean(config.cloudinary.cloudName) && url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/video/upload/`)));

/** POST multipart field "file" -> { url } */
export const uploadVideo = [
  (req, res, next) => videoUpload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'The video must be 5 MB or smaller'));
    if (!err && req.file && !looksLikeVideo(req.file.buffer)) return next(new ApiError(400, BAD_VIDEO));
    next(err);
  }),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose a video to upload');
    sendResponse(res, 201, 'Uploaded', { url: await storeMedia(req.file, VIDEO[req.file.mimetype]) });
  }),
];
