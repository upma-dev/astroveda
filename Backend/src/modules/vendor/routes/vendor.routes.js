import express from 'express';
import { liveSession, logout } from '../../../core/auth/session.js';
import * as c from '../controllers/vendor.controller.js';
import { selfieRoutes } from '../../selfie/selfie.js';
import { uploadPrivate, viewPrivate } from '../../../core/secure/privateFiles.js';
import { Astrologer } from '../../astrology/admin/models/astrologer.model.js';

const router = express.Router();

// a token of a deleted account, or one from before a logout, stops working at once
router.use(liveSession(Astrologer));
router.post('/logout', logout(Astrologer));
router.use('/selfie', selfieRoutes);
const myPhone = async (req) => (await Astrologer.findById(req.user.sub).select('phone').lean())?.phone;
router.post('/private', uploadPrivate(myPhone));
router.get('/private/:name', viewPrivate(myPhone));
router.get('/me', c.getMe);
router.delete('/me', c.deleteMe);
router.patch('/me', c.updateMe);
router.get('/service-options', c.serviceOptions);
router.get('/astro-categories', c.astroCategories);
router.get('/dashboard', c.dashboard);

router.get('/reviews', c.reviews);
router.get('/bookings', c.listBookings);
router.get('/bookings/:id/customer', c.bookingCustomer);
router.get('/bookings/:id/kundli', c.bookingKundli);
router.post('/bookings/:id/accept', c.acceptBooking);
router.post('/bookings/:id/reject', c.rejectBooking);
router.post('/bookings/:id/complete', c.finishBooking);

router.get('/earnings', c.earnings);
router.post('/withdrawals', c.requestWithdrawal);

router.get('/subscription-plans', c.subscriptionPlans);
router.post('/subscriptions', c.requestSubscription);
router.post('/broadcast', c.broadcastToClients);

router.get('/categories', c.categories);
router.get('/products', c.listProducts);
router.post('/products', c.createProduct);
router.patch('/products/:id', c.updateProduct);
router.delete('/products/:id', c.deleteProduct);

router.get('/orders', c.listOrders);
router.post('/orders/:id/status', c.updateOrder);

export default router;
