import rateLimit from 'express-rate-limit';
import { uploadImage } from '../../uploads/upload.controller.js';
import { supportUser } from '../../ecommerce/support/support.js';
import express from 'express';
import { liveSession, logout } from '../../../core/auth/session.js';
import { Customer } from '../../astrology/admin/models/customer.model.js';
import * as c from '../controllers/user.controller.js';
import * as kd from '../controllers/kundli.controller.js';
import * as kr from '../controllers/kundliRecord.controller.js';
import { yearly } from '../controllers/yearly.controller.js';
import * as af from '../controllers/appFeedback.controller.js';
import * as ps from '../controllers/partnerSketch.controller.js';
import * as palm from '../controllers/palmReading.controller.js';
import { receiveImage } from '../../uploads/upload.controller.js';
import * as ai from '../controllers/aiConsult.controller.js';
import { searchPlaces } from '../places.js';

const router = express.Router();

// a token of a deleted account, or one from before a logout, stops working at once
router.use(liveSession(Customer));
router.post('/logout', logout(Customer));

router.get('/me', c.getMe);
router.patch('/me', c.updateMe);
router.delete('/me', c.deleteMe);

router.get('/home', c.home);
router.get('/topic-config', c.topicConfig);
router.get('/specials', c.specials);

// Kundli, Kundli Milan and Rashifal: free for everyone signed in, for anyone's birth details. Limited per account (the AI reading costs money).
const kundliLimit = rateLimit({ windowMs: 10 * 60_000, max: 20, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many requests. Please try again in a few minutes.' } });
router.get('/kundli/cities', kd.cities);
router.get('/places', rateLimit({ windowMs: 60_000, max: 40, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Please type a little slower.' } }), searchPlaces);
router.get('/tools', kd.tools);
router.get('/kundli/saved', kr.saved);
router.get('/kundli/saved/:id', kr.savedOne);
router.delete('/kundli/saved/:id', kr.forget);
const previewLimit = rateLimit({ windowMs: 10 * 60_000, max: 40, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many requests. Please try again in a few minutes.' } });
router.post('/kundli/preview', previewLimit, kd.kundliPreview);
router.post('/kundli/match/preview', previewLimit, kd.milanPreview);
router.post('/kundli', kundliLimit, kd.kundli);
router.post('/kundli/pdf', kundliLimit, kd.kundliDownload);
router.post('/kundli/share', kundliLimit, kd.shareReport);
router.post('/kundli/match', kundliLimit, kd.milan);
router.post('/kundli/match/pdf', kundliLimit, kd.milanDownload);
router.get('/rashifal/:sign', kd.rashifal);
// Partner sketch: paid from the wallet (Price Management)
router.get('/partner-sketch', ps.mine);
router.get('/partner-sketch/:id', ps.one);
router.get('/partner-sketch/:id/download-key', ps.downloadKey);
router.post('/partner-sketch', rateLimit({ windowMs: 10 * 60_000, max: 6, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many requests. Please try again in a few minutes.' } }), ps.create);
// Palm reading: a photo of the palm is read by the AI; the photo itself is not kept
router.get('/palm-reading', palm.mine);
router.post('/palm-reading', rateLimit({ windowMs: 10 * 60_000, max: 6, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Too many requests. Please try again in a few minutes.' } }), receiveImage, palm.create);
router.get('/app-feedback', af.mine);
router.post('/app-feedback', rateLimit({ windowMs: 60_000, max: 10, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Please wait a moment.' } }), af.rateApp);
router.post('/yearly/:topic', rateLimit({ windowMs: 60_000, max: 40, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Please go a little slower.' } }), yearly);

// AI consultation: free up to the admin's daily limit (Price Management), answered from the person's birth chart
router.get('/ai-consult/status', ai.aiStatus);
router.get('/ai-consult/history', ai.aiHistory);
router.get('/ai-consult/chats', ai.aiChats);
router.post('/ai-consult', rateLimit({ windowMs: 60_000, max: 10, keyGenerator: (req) => req.user.sub, message: { success: false, message: 'Please wait a moment before asking again.' } }), ai.aiConsult);
router.get('/meta', c.meta);
router.get('/services', c.services);
router.get('/banners', c.banners);
router.get('/astrologers', c.listAstrologers);
router.get('/astrologers/:id', c.getAstrologer);

router.post('/bookings', c.bookConsultation);
router.get('/bookings/:id', c.myBooking);
router.get('/bookings', c.myBookings);
router.post('/bookings/:id/cancel', c.cancelMyBooking);
router.post('/bookings/:id/refund', c.requestRefund);
router.post('/bookings/:id/review', c.rateBooking);
router.post('/bookings/:id/extend', c.extendMyBooking);
router.post('/bookings/:id/end', c.endMyBooking);
router.get('/pricing', c.pricing);

router.get('/subscription-plans', c.subscriptionPlans);
router.post('/subscriptions', c.buySubscription);
router.get('/daily-horoscope', c.dailyHoroscope);

router.get('/wallet', c.wallet);
router.post('/wallet/topup', c.topUp);
router.post('/wallet/razorpay/order', c.walletOrder);
router.post('/wallet/razorpay/verify', c.walletVerify);
router.post('/orders/razorpay/order', c.shopPayOrder);
router.post('/orders/razorpay/verify', c.shopPayVerify);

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
