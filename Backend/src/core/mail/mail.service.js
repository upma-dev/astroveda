import { onEnvChange } from '../system/envSettings.js';
import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import { getPricing } from '../pricing/pricing.service.js';
import { fileURLToPath } from 'url';
import { PHOTO_CID, ASTRO_CID, APP_CID, APP_FOOTER, MSG_CID, MSG_IMAGE, appFooter } from './templates.js';
import { landingContent } from '../settings/siteContent.js';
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

const PHOTO = fileURLToPath(new URL('../../../assets/brand-logo.png', import.meta.url));
/** Adds the header photo to e-mails whose layout shows it. */
export const withPhoto = (html, attachments = []) => (html.includes(`cid:${PHOTO_CID}`) ? [...attachments, { filename: 'logo.png', path: PHOTO, cid: PHOTO_CID }] : attachments);

/**
 * The astrologer's picture as a mail attachment, or null (then the mail keeps the app's own photo). It is fetched here with a short
 * timeout, so a slow or broken picture can never stop the mail itself.
 */
const readImage = async (imageUrl) => {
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
    return content?.length ? content : null;
  } catch {
    return null;
  }
};
export const astrologerPhoto = async (imageUrl) => {
  const content = await readImage(imageUrl);
  return content ? { filename: 'astrologer.jpg', content, cid: ASTRO_CID } : null;
};

/** Fills the footer: the app's logo and its download links (the store links the admin set; if none, the website). */
const withAppFooter = async (html, business) => {
  if (!html.includes(APP_FOOTER)) return html;
  const apps = (await landingContent().catch(() => null))?.apps || {};
  const links = [['Download on Google Play', apps.playStore], ['Download on the App Store', apps.appStore]].filter(([, url]) => url);
  if (!links.length) links.push(['Open the app', config.frontendUrl.split(',')[0].trim()]);
  return html.replace(APP_FOOTER, appFooter({ links, name: business.name }));
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends one e-mail. Never throws and never blocks the caller (fire and forget): a mail problem must not break a booking or an order.
 * Returns true when the mail was handed to the SMTP server.
 */
export const sendMail = async ({ to, subject, html, text, attachments, imageUrl }) => {
  try {
    if (!to || !EMAIL_RE.test(String(to))) return false;
    const pricing = await getPricing();
    if (!pricing.email.enabled) return false;
    if (!mailReady()) { console.warn(`[mail] SMTP is not configured, skipped "${subject}"`); return false; }
    html = await withAppFooter(html, pricing.business);
    // the picture the admin put in this message (if any), and the logo the admin chose for the mail (else the app's own)
    const picture = imageUrl ? await readImage(imageUrl) : null;
    html = html.replace(MSG_IMAGE, picture ? `<img src="cid:${MSG_CID}" alt="" style="display:block;width:100%;max-width:100%;border-radius:10px;margin:0 0 14px">` : '');
    const logo = (pricing.email.logoUrl && (await readImage(pricing.email.logoUrl))) || fs.readFileSync(PHOTO);
    const own = [...(picture ? [{ filename: 'picture.jpg', content: picture, cid: MSG_CID }] : []), ...[PHOTO_CID, APP_CID].filter((cid) => html.includes(`cid:${cid}`)).map((cid) => ({ filename: 'logo.png', content: logo, cid }))];
    await getTransport().sendMail({ from: config.mailFrom || `"${pricing.business.name}" <${config.smtp.user}>`, to, subject, html, text: text || html.replace(/<[^>]+>/g, ' '), attachments: [...(attachments || []), ...own] });
    return true;
  } catch (e) {
    console.error('[mail] failed:', e.message);
    return false;
  }
};
