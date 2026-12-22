import { onEnvChange } from '../system/envSettings.js';
import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import { getPricing } from '../pricing/pricing.service.js';
import { fileURLToPath } from 'url';
import { PHOTO_CID, ASTRO_CID } from './templates.js';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '../../modules/uploads/upload.controller.js';

let transport = null;
onEnvChange(() => { transport = null; });
export const mailReady = () => Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
const getTransport = () => {
  if (!transport) transport = nodemailer.createTransport({ host: config.smtp.host, port: config.smtp.port, secure: config.smtp.secure, auth: { user: config.smtp.user, pass: config.smtp.pass } });
  return transport;
};

const PHOTO = fileURLToPath(new URL('../../../assets/brand-person.jpg', import.meta.url));
/** Adds the header photo to e-mails whose layout shows it. */
export const withPhoto = (html, attachments = []) => (html.includes(`cid:${PHOTO_CID}`) ? [...attachments, { filename: 'photo.jpg', path: PHOTO, cid: PHOTO_CID }] : attachments);

/**
 * The astrologer's picture as a mail attachment, or null (then the mail keeps the app's own photo). It is fetched here with a short
 * timeout, so a slow or broken picture can never stop the mail itself.
 */
export const astrologerPhoto = async (imageUrl) => {
  try {
    const url = String(imageUrl || '');
    let content = null;
    if (/^https?:\/\//i.test(url)) {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok && Number(res.headers.get('content-length') || 0) < 3_000_000) content = Buffer.from(await res.arrayBuffer());
    } else if (url.startsWith('/uploads/')) {
      const file = path.join(UPLOAD_DIR, path.basename(url));
      if (fs.existsSync(file)) content = fs.readFileSync(file);
    }
    return content?.length ? { filename: 'astrologer.jpg', content, cid: ASTRO_CID } : null;
  } catch {
    return null;
  }
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends one e-mail. Never throws and never blocks the caller (fire and forget): a mail problem must not break a booking or an order.
 * Returns true when the mail was handed to the SMTP server.
 */
export const sendMail = async ({ to, subject, html, text, attachments }) => {
  try {
    if (!to || !EMAIL_RE.test(String(to))) return false;
    const pricing = await getPricing();
    if (!pricing.email.enabled) return false;
    if (!mailReady()) { console.warn(`[mail] SMTP is not configured, skipped "${subject}"`); return false; }
    await getTransport().sendMail({ from: config.mailFrom || `"${pricing.business.name}" <${config.smtp.user}>`, to, subject, html, text: text || html.replace(/<[^>]+>/g, ' '), attachments: withPhoto(html, attachments) });
    return true;
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return false;
  }
};
