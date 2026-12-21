import { shared } from '../sharedLimits.js';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { login, me, refresh, revoke } from './auth.controller.js';
import { sendOtp, verifyOtp } from './otp.controller.js';
import { authMiddleware, registrationAuth } from './auth.middleware.js';
import { registerPartner } from './partnerRegistration.controller.js';
import { uploadImage } from '../../modules/uploads/upload.controller.js';
import { uploadPrivate, viewPrivate } from '../secure/privateFiles.js';

const router = express.Router();
let limiters = 0;
const limiter = (max) => rateLimit({ windowMs: 15 * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, ...shared(`auth${limiters += 1}`) });

router.post('/admin/login', limiter(20), login);
router.get('/admin/me', authMiddleware, me);
router.post('/refresh', limiter(120), refresh);
router.post('/revoke', limiter(60), revoke);

router.post('/otp/send', limiter(20), sendOtp);
router.post('/otp/verify', limiter(30), verifyOtp);

// Partner registration: the number is verified first, then the whole profile is submitted (and only then created)
router.post('/partner/register', limiter(30), registrationAuth, registerPartner);
router.post('/partner/uploads', limiter(60), registrationAuth, uploadImage);
// identity documents: encrypted, and only the person who is registering can look at them again
const registering = (req) => req.registration.phone;
router.post('/partner/private', limiter(60), registrationAuth, uploadPrivate(registering));
router.get('/partner/private/:name', limiter(200), registrationAuth, viewPrivate(registering));

export default router;
