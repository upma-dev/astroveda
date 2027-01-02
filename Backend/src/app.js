import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { config } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { appUpdates } from './core/system/appUpdates.js';
import { UPLOAD_DIR } from './modules/uploads/upload.controller.js';

const app = express();

app.disable('x-powered-by');
// behind a host's proxy (Render, nginx) the visitor's own address is in X-Forwarded-For; without this everyone shares one rate limit
if (config.nodeEnv === 'production') app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.frontendUrl.split(',').map((s) => s.trim()), credentials: true }));
app.use(express.json({ limit: '2mb' }));
if (config.nodeEnv !== 'test') app.use(morgan('dev'));

app.use('/uploads', (_req, res, next) => { res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); next(); }, express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));

app.use('/api/v1/app-updates', appUpdates); // new versions of the phone apps; before the limit below, which would stop many phones on one network

// A signed-in person is counted by account, so people sharing one mobile network or office Wi-Fi do not use up each
// other's requests. Only a token we signed counts; everyone else is counted by address.
const account = (req) => {
  try { return jwt.verify(String(req.headers.authorization || '').replace(/^Bearer /, ''), config.jwtAccessSecret).sub; } catch { return ''; }
};
app.use(
  '/api',
  rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: (req) => (account(req) ? config.rateLimitMax * 5 : config.rateLimitMax),
    keyGenerator: (req) => account(req) || req.ip,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
