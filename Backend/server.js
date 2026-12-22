import http from 'http';
import app from './src/app.js';
import { config, assertConfig } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { startEnvSettings } from './src/core/system/envSettings.js';
import { initSocket } from './src/realtime/socket.js';
import { startSessionSweeper } from './src/modules/astrology/services/session.service.js';
import { startRequestTimeout } from './src/modules/astrology/services/booking.service.js';
import { prepareSubscriptions } from './src/modules/astrology/services/subscription.service.js';
import { startDailyMessages } from './src/core/notifications/daily.service.js';
import { startHoroscopes } from './src/core/notifications/horoscope.service.js';
import { startAiTimeUp } from './src/modules/user/controllers/aiConsult.controller.js';
import './src/modules/calls/call.service.js'; // registers the WebRTC signalling socket event

const SHUTDOWN_TIMEOUT_MS = 10000;
let server = null;

const gracefulShutdown = async (signal) => {
  console.log(`${signal} received, starting graceful shutdown`);
  if (!server) process.exit(0);
  server.close(async () => {
    try {
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error(`Shutdown error: ${err.message}`);
      process.exit(1);
    }
  });
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
};

const startServer = async () => {
  await connectDB();
  await startEnvSettings(); // keys saved in the admin panel win over .env
  assertConfig();
  await prepareSubscriptions();
  server = http.createServer(app);
  await initSocket(server);
  server.listen(config.port, () => {
    // timers (session end, daily messages, horoscope) run in one process only; PM2 numbers them from 0
    if ((process.env.NODE_APP_INSTANCE || '0') === '0') {
      startSessionSweeper();
      startRequestTimeout();
      startDailyMessages();
      startHoroscopes();
      startAiTimeUp();
    }
    console.log(`Astro Samadhan API running on port ${config.port} (${config.nodeEnv})`);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
