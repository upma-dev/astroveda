import http from 'http';
import app from './src/app.js';
import { config } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { initSocket } from './src/realtime/socket.js';
import { startSessionSweeper } from './src/modules/astrology/services/session.service.js';
import { prepareSubscriptions } from './src/modules/astrology/services/subscription.service.js';
import { startDailyMessages } from './src/core/notifications/daily.service.js';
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
  await prepareSubscriptions();
  server = http.createServer(app);
  initSocket(server);
  server.listen(config.port, () => {
    startSessionSweeper();
    startDailyMessages();
    console.log(`Astrology Samadhan API running on port ${config.port} (${config.nodeEnv})`);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
