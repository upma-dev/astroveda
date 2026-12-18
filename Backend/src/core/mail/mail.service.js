import { onEnvChange } from '../system/envSettings.js';
import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import { getPricing } from '../pricing/pricing.service.js';
import { fileURLToPath } from 'url';
import { PHOTO_CID } from './templates.js';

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
