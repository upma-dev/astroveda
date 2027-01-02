import { getUiLanguage, putUiLanguage } from '../core/settings/uiLanguage.js';
import { translateForApp } from '../core/i18n/translateText.js';
import { appGate } from '../core/settings/appControl.js';
import systemRoutes from '../core/system/system.routes.js';
import { userLive, vendorLive } from '../modules/live/live.js';
import express from 'express';
import authRoutes from '../core/auth/auth.routes.js';
import { authMiddleware, requireRole } from '../core/auth/auth.middleware.js';
import { getSetting, putSetting } from '../core/settings/setting.controller.js';
import astrologyAdminRoutes from '../modules/astrology/admin/routes/astrology.admin.routes.js';
import ecommerceAdminRoutes from '../modules/ecommerce/admin/routes/ecommerce.admin.routes.js';
import userRoutes from '../modules/user/routes/user.routes.js';
import vendorRoutes from '../modules/vendor/routes/vendor.routes.js';
import { uploadImage, uploadAudio, uploadVideo } from '../modules/uploads/upload.controller.js';
import { viewPrivate } from '../core/secure/privateFiles.js';
import { appConfig, partnerOptions } from '../core/settings/appConfig.controller.js';
import { getSignupConfig, putSignupConfig } from '../core/settings/signupConfig.js';
import { getPartnerSignup, putPartnerSignup } from '../core/settings/partnerSignup.js';
import { listNotifications, markAllRead, markRead, clearAll } from '../core/notifications/notification.controller.js';
// DELIVERY BOY (OFF): import { deliveryAuth, deliveryRoutes, deliveryAdmin } from '../modules/delivery/delivery.routes.js';
import { courierAdmin } from '../modules/delivery/courier.routes.js';
import { pushRoutes } from '../core/notifications/push.js';
import callRoutes from '../modules/calls/call.routes.js';
import { adminGetPricing, adminPutPricing } from '../core/pricing/pricing.controller.js';
import chatRoutes from '../modules/chat/chat.routes.js';
import rateLimit from 'express-rate-limit';
import { legalList, legalPage, adminLegal, saveLegal, adminLanding, saveLanding } from '../core/settings/siteContent.js';
import { openShared } from '../modules/user/controllers/kundli.controller.js';
import { download as downloadSketch } from '../modules/user/controllers/partnerSketch.controller.js';
import { ask as askAssistant, landing } from '../modules/assistant/assistant.controller.js';

const router = express.Router();

router.use(appGate); // Admin > Global > App control
router.get('/v1/health', (_req, res) => res.status(200).json({ status: 'UP', message: 'Server is healthy' }));

// Public (no login): login-screen images etc. managed by the admin
router.get('/v1/public/app-config', appConfig);
router.get('/v1/public/signup-config', getSignupConfig);
router.get('/v1/public/partner-signup', getPartnerSignup);
router.get('/v1/public/partner-options', partnerOptions);
router.get('/v1/public/landing', landing);
router.get('/v1/public/legal', legalList);
// a shared Kundli link: the PDF, for anyone who has the link (each open draws a PDF, so limited per visitor)
router.get('/v1/public/report/:token', rateLimit({ windowMs: 60_000, max: 20, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many requests. Please wait a minute.' } }), openShared);
// a sketch as a file, with a 10 minute key from /user/partner-sketch/:id/download-key; the file name at the end is only for the phone's downloader
router.get('/v1/public/sketch/:key/:name', rateLimit({ windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many requests. Please wait a minute.' } }), downloadSketch);
router.get('/v1/public/legal/:slug', legalPage);
// the chat bot costs money per answer, so each visitor gets a limited number of questions
// no login here, so also a daily ceiling for each address (generous: many phones can share one)
router.post('/v1/public/assistant', rateLimit({ windowMs: 24 * 3_600_000, max: 200, standardHeaders: false, legacyHeaders: false, message: { success: false, message: 'Today\'s chat limit is over. Please try again tomorrow.' } }), rateLimit({ windowMs: 60_000, max: 12, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many questions. Please wait a minute.' } }), askAssistant);

// Auth (admin email+password, user / vendor mobile OTP)
// DELIVERY BOY (OFF): router.use('/v1/auth/delivery', deliveryAuth);
router.use('/v1/auth', authRoutes);

// Each mode is only reachable with a token of its own role.
const as = (role) => [authMiddleware, requireRole(role)];

router.get('/v1/admin/settings/:key', as('ADMIN'), getSetting);
router.put('/v1/admin/settings/:key', as('ADMIN'), putSetting);
router.use('/v1/admin/system', as('ADMIN'), systemRoutes);
router.get('/v1/admin/pricing', as('ADMIN'), adminGetPricing);
router.put('/v1/admin/pricing', as('ADMIN'), adminPutPricing);
router.post('/v1/admin/uploads', as('ADMIN'), uploadImage);
router.post('/v1/admin/uploads/audio', as('ADMIN'), uploadAudio);
router.post('/v1/admin/uploads/video', as('ADMIN'), uploadVideo);
router.get('/v1/admin/private/:name', as('ADMIN'), viewPrivate());
router.put('/v1/admin/signup-config', as('ADMIN'), putSignupConfig);
router.get('/v1/admin/legal', as('ADMIN'), adminLegal);
router.put('/v1/admin/legal', as('ADMIN'), saveLegal);
router.get('/v1/admin/landing', as('ADMIN'), adminLanding);
router.put('/v1/admin/landing', as('ADMIN'), saveLanding);
router.put('/v1/admin/partner-signup', as('ADMIN'), putPartnerSignup);
router.post('/v1/vendor/uploads', as('VENDOR'), uploadImage);
router.use('/v1/admin/astrology', as('ADMIN'), astrologyAdminRoutes);
router.use('/v1/admin/ecommerce', as('ADMIN'), ecommerceAdminRoutes);

// Notifications + calls: same handlers for every role, scoped by the token
for (const [prefix, role] of [['admin', 'ADMIN'], ['user', 'USER'], ['vendor', 'VENDOR']]) { // DELIVERY BOY (OFF): ['delivery', 'DELIVERY']
  router.use(`/v1/${prefix}/push-token`, as(role), pushRoutes);
  router.get(`/v1/${prefix}/language`, as(role), getUiLanguage);
  router.put(`/v1/${prefix}/language`, as(role), putUiLanguage);
  router.post(`/v1/${prefix}/translate`, as(role), translateForApp);
  router.get(`/v1/${prefix}/notifications`, as(role), listNotifications);
  router.post(`/v1/${prefix}/notifications/read-all`, as(role), markAllRead);
  router.delete(`/v1/${prefix}/notifications`, as(role), clearAll);
  router.post(`/v1/${prefix}/notifications/:id/read`, as(role), markRead);
}
router.use('/v1/user/calls', as('USER'), callRoutes);
router.use('/v1/vendor/calls', as('VENDOR'), callRoutes);
router.use('/v1/user/chats', as('USER'), chatRoutes);
router.use('/v1/vendor/chats', as('VENDOR'), chatRoutes);

// DELIVERY BOY (OFF): router.use('/v1/delivery', as('DELIVERY'), deliveryRoutes);
// DELIVERY BOY (OFF): router.use('/v1/admin/ecommerce', as('ADMIN'), deliveryAdmin);
router.use('/v1/admin/ecommerce', as('ADMIN'), courierAdmin);
router.use('/v1/user/live', as('USER'), userLive);
router.use('/v1/vendor/live', as('VENDOR'), vendorLive);
router.use('/v1/user', as('USER'), userRoutes);
router.use('/v1/vendor', as('VENDOR'), vendorRoutes);

export default router;
