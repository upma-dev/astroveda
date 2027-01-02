import dotenv from 'dotenv';
import { decryptEnv } from './envCrypto.js';

dotenv.config();
decryptEnv(); // values written as enc:v1:... (node scripts/env-crypt.js encrypt) are opened here

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  mongoDbName: process.env.MONGODB_DB_NAME || 'astrology_samadhan',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || '',
  jwtAccessExpires: process.env.JWT_ACCESS_EXPIRES || '1h',
  refreshDays: Number(process.env.JWT_REFRESH_DAYS) || 60, // how long a person stays signed in without opening the app
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 300,
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 10,
  // Test-mode switches. Default ON outside production only. The shared test OTP stops working once SMS is set up (see otp.controller.js).
  useDefaultOtp: process.env.USE_DEFAULT_OTP ? process.env.USE_DEFAULT_OTP === 'true' : (process.env.NODE_ENV || 'development') !== 'production',
  defaultOtp: process.env.DEFAULT_OTP || '', // no built-in code: without DEFAULT_OTP in .env, test login is off
  // one number for the user app and one for the astrologer / vendor app that may still use the test OTP then (Play Store review)
  testPhone: process.env.TEST_PHONE || '',
  testPhonePartner: process.env.TEST_PHONE_PARTNER || '', // astrologer
  testPhoneVendor: process.env.TEST_PHONE_VENDOR || '',
  // Login OTP by SMS (SMS India Hub). `template` is the DLT-approved text, with {#var#} where the code goes.
  sms: { apiKey: process.env.SMSINDIAHUB_API_KEY || '', senderId: process.env.SMSINDIAHUB_SENDER_ID || '', entityId: process.env.SMSINDIAHUB_ENTITY_ID || '', templateId: process.env.SMSINDIAHUB_TEMPLATE_ID || '', template: process.env.SMSINDIAHUB_OTP_TEXT || '' },
  // Calls: Agora is primary; WebRTC (peer-to-peer over Socket.IO signalling) is the fallback.
  agoraAppId: process.env.AGORA_APP_ID || '',
  agoraAppCertificate: process.env.AGORA_APP_CERTIFICATE || '',
  callProvider: process.env.CALL_PROVIDER || 'auto', // auto | agora | webrtc
  callRingTimeoutMs: Number(process.env.CALL_RING_TIMEOUT_MS) || 45000,
  razorpay: { keyId: process.env.RAZORPAY_KEY_ID || '', keySecret: process.env.RAZORPAY_KEY_SECRET || '' },
  stunUrls: (process.env.STUN_URLS || 'stun:stun.l.google.com:19302').split(',').map((s) => s.trim()).filter(Boolean),
  turn: { urls: (process.env.TURN_URLS || '').split(',').map((s) => s.trim()).filter(Boolean), username: process.env.TURN_USERNAME || '', credential: process.env.TURN_CREDENTIAL || '' },
  // Encrypts identity documents and numbers. 64 hex characters; the same value everywhere the database is shared.
  dataKey: process.env.DATA_ENCRYPTION_KEY || '',
  // Pictures (products, banners, profiles, reviews). Leave empty to keep them on the server's disk.
  cloudinary: { cloudName: process.env.CLOUDINARY_CLOUD_NAME || '', apiKey: process.env.CLOUDINARY_API_KEY || '', apiSecret: process.env.CLOUDINARY_API_SECRET || '', folder: process.env.CLOUDINARY_FOLDER || 'astrology-samadhan' },
  // E-mail (bills, booking confirmations). Leave SMTP_HOST empty to switch e-mail off: nothing else breaks.
  smtp: { host: process.env.SMTP_HOST || '', port: Number(process.env.SMTP_PORT) || 587, secure: process.env.SMTP_SECURE === 'true', user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '' },
  mailFrom: process.env.MAIL_FROM || '',
  // AI assistant ("Samadhan AI"). Leave the key empty to switch the chat bot off.
  // Free option: any OpenAI-compatible provider (Google Gemini free tier, Groq, ...). When AI_API_KEY is set it is used instead of Anthropic.
  aiApiKey: process.env.AI_API_KEY || '',
  aiBaseUrl: (process.env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/+$/, ''),
  aiModel: process.env.AI_MODEL || 'gemini-3.5-flash-lite',
  // Backup AI (used only when the main one fails or is busy). Defaults are for Groq's free plan.
  ai2ApiKey: process.env.AI2_API_KEY || '',
  ai2BaseUrl: (process.env.AI2_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
  ai2Model: process.env.AI2_MODEL || 'openai/gpt-oss-120b',
  // Partner sketch pictures: Cloudflare Workers AI (free daily allowance). Leave empty to switch the feature off.
  cloudflare: { accountId: process.env.CLOUDFLARE_ACCOUNT_ID || '', apiToken: process.env.CLOUDFLARE_API_TOKEN || '' },
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  allowTestPayments: process.env.ALLOW_TEST_PAYMENTS ? process.env.ALLOW_TEST_PAYMENTS === 'true' : (process.env.NODE_ENV || 'development') !== 'production',
};

/** Checked once the admin panel's saved keys are loaded (some of them live there, not in .env). */
export const assertConfig = () => {
  if (config.nodeEnv === 'production' && !/^[0-9a-f]{64}$/i.test(config.dataKey)) throw new Error('DATA_ENCRYPTION_KEY (64 hex characters) is required in production: set it in .env or Admin > Global > Env keys');
  if (!config.jwtAccessSecret) {
    if (config.nodeEnv === 'production') throw new Error('JWT_ACCESS_SECRET is required in production: set it in .env or Admin > Global > Env keys');
    config.jwtAccessSecret = 'dev-only-insecure-secret';
  }
};
