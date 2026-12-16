import rateLimit from 'express-rate-limit';
import { uploadImage } from '../../uploads/upload.controller.js';
import { supportUser } from '../../ecommerce/support/support.js';
import express from 'express';
import * as c from '../controllers/user.controller.js';

const router = express.Router();

router.get('/me', c.getMe);
router.patch('/me', c.updateMe);

router.get('/home', c.home);
router.get('/meta', c.meta);
router.get('/banners', c.banners);
router.get('/astrologers', c.listAstrologers);
router.get('/astrologers/:id', c.getAstrologer);

router.post('/bookings', c.bookConsultation);
router.get('/bookings', c.myBookings);
router.post('/bookings/:id/cancel', c.cancelMyBooking);
router.post('/bookings/:id/review', c.rateBooking);
router.post('/bookings/:id/extend', c.extendMyBooking);
router.post('/bookings/:id/end', c.endMyBooking);
router.get('/pricing', c.pricing);

router.get('/subscription-plans', c.subscriptionPlans);
router.post('/subscriptions', c.buySubscription);

router.get('/wallet', c.wallet);
router.post('/wallet/topup', c.topUp);

router.get('/shop/categories', c.shopCategories);
router.get('/shop/products', c.listProducts);
router.get('/shop/products/:id', c.getProduct);
router.post('/shop/products/:id/reviews', c.addProductReview);
// photos for a review; limited, so one account cannot fill the image storage
router.get('/orders/:id', c.myOrder);
router.use('/support', supportUser);
router.post('/uploads', rateLimit({ windowMs: 10 * 60_000, max: 15, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many uploads. Please wait a few minutes.' } }), uploadImage);
router.get('/coupons', c.coupons);
router.get('/serviceable', c.serviceable);
router.post('/orders/quote', c.cartQuote);
router.post('/orders', c.checkout);
router.get('/orders', c.myOrders);
router.post('/orders/:id/cancel', c.cancelMyOrder);
router.post('/orders/:id/return', c.returnMyOrder);

export default router;
