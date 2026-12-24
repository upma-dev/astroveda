import { exportCustomers } from '../controllers/customerExport.controller.js';
import { makeCrud } from '../../../../utils/crud.js';
import { YearlyRashifal, MuhuratDate } from '../models/astroContent.model.js';
import { recordList, recordOne, recordDelete, recordRestore, recordPurge, recordPdf } from '../../../user/controllers/kundliRecord.controller.js';
import express from 'express';
import { AppFeedback } from '../../../user/appFeedback.model.js';
import { mountCrud } from '../../../../utils/crud.js';
import * as c from '../controllers/astrology.controller.js';
import { getChat, listChats } from '../../../chat/chat.admin.js';
import * as sc from '../controllers/subscription.controller.js';
import { selfieCrud, selfieImage, reviewSelfie } from '../../../selfie/selfie.js';

const router = express.Router();

router.get('/dashboard', c.dashboard);

router.get('/customers/export', exportCustomers);
mountCrud(router, '/customers', c.customers);
mountCrud(router, '/astrologers', c.astrologers);
mountCrud(router, '/categories', c.categories);
mountCrud(router, '/bookings', c.bookings, { create: false, remove: false });
mountCrud(router, '/disputes', c.disputes, { create: false, remove: false });
mountCrud(router, '/complaints', c.complaints, { create: false, remove: false });
mountCrud(router, '/app-ratings', makeCrud(AppFeedback, { search: ['comment'], filters: ['rating'], populate: [{ path: 'customer', select: 'name phone' }] }), { create: false, update: false, remove: false });
mountCrud(router, '/services', c.services);
mountCrud(router, '/horoscopes', c.horoscopes);
mountCrud(router, '/yearly-rashifal', makeCrud(YearlyRashifal, { search: ['sign', 'content'], filters: ['topic', 'sign', 'year'] }));
mountCrud(router, '/muhurat-dates', makeCrud(MuhuratDate, { search: ['date', 'note'], filters: ['ceremony', 'action'], sort: { date: 1 } }));
mountCrud(router, '/ai-guides', c.aiGuides);
router.get('/kundli-records', recordList);
router.get('/kundli-records/:id', recordOne);
router.delete('/kundli-records/:id', recordDelete);
router.post('/kundli-records/:id/restore', recordRestore);
router.delete('/kundli-records/:id/permanent', recordPurge);
router.post('/kundli-records/:id/pdf', recordPdf);
mountCrud(router, '/reports', c.reports);
mountCrud(router, '/transactions', c.transactions, { create: false, update: false, remove: false });
mountCrud(router, '/payouts', c.payouts, { create: false, update: false, remove: false });
mountCrud(router, '/banners', c.banners);
mountCrud(router, '/push-notifications', c.pushNotifications, { create: false, update: false });

mountCrud(router, '/subscription-features', sc.features);
mountCrud(router, '/subscription-plans', sc.plans);
mountCrud(router, '/subscriptions', sc.subscriptions, { create: false, update: false, remove: false });
router.post('/subscriptions/:id/activate', sc.activate);
router.post('/subscriptions/:id/reject', sc.reject);

mountCrud(router, '/calls', c.calls, { create: false, update: false, remove: false });
router.get('/chats', listChats);
router.get('/chats/:bookingId', getChat);

router.post('/bookings/:id/complete', c.completeBookingAdmin);
router.post('/bookings/:id/cancel', c.cancelBookingAdmin);
router.post('/bookings/:id/message', c.messageBookingUser);
router.post('/disputes/:id/resolve', c.resolveDispute);
router.post('/payouts/:id/settle', c.settlePayout);
router.post('/push-notifications/send', c.sendPush);
// the Vendors page: its own list, the same create / edit as any partner
mountCrud(router, '/sellers', { ...c.astrologers, list: c.sellers, remove: c.removeSeller });
mountCrud(router, '/auto-messages', sc.autoMessages);
mountCrud(router, '/selfies', selfieCrud, { create: false, update: false, remove: false });
router.get('/selfies/:id/image', selfieImage);
router.post('/selfies/:id/review', reviewSelfie);
router.post('/auto-messages/:id/send-now', sc.sendMessageNow);
router.get('/predictions/:sign', sc.predictRashi);

export default router;
