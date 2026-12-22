import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

let io = null;
const handlers = new Map(); // event -> fn(user, payload, ack)

/** Rooms: admin -> "admin", others -> "user:<id>" / "vendor:<id>". */
export const roomOf = (role, id) => (role === 'ADMIN' ? 'admin' : `${String(role).toLowerCase()}:${id}`);

/** Other modules register socket events here (keeps this file free of circular imports). */
export const onSocketEvent = (event, fn) => handlers.set(event, fn);

export const emitTo = (role, id, event, payload) => {
  if (io) io.to(roomOf(role, id)).emit(event, payload);
};

/** True when this person has the app open right now (at least one live connection). */
export const isConnected = async (role, id) => {
  if (!io) return false;
  try { return (await io.in(roomOf(role, id)).fetchSockets()).length > 0; } catch { return false; }
};

// ---- presence: "online" is exactly the astrologer's Online switch, even when the app is closed ----
/** Tells every user app that an astrologer went online / offline, so lists update without polling. */
export const broadcastPresence = (id, isOnline) => { if (io) io.to('role:USER').emit('astrologer:presence', { id: String(id), isOnline }); };

/** Tells every user app that an astrologer started / finished a live consultation, so the Busy tag follows it. */
export const broadcastBusy = (id, busy) => { if (io) io.to('role:USER').emit('astrologer:busy', { id: String(id), busy }); };

export const initSocket = async (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: config.frontendUrl.split(',').map((s) => s.trim()), credentials: true },
    pingInterval: 20000,
    pingTimeout: 20000,
  });

  // with several processes, Redis carries a message to whichever one the person is connected to
  if (process.env.REDIS_URL) {
    const [{ createClient }, { createAdapter }] = await Promise.all([import('redis'), import('@socket.io/redis-adapter')]);
    const pub = createClient({ url: process.env.REDIS_URL });
    const sub = pub.duplicate();
    for (const c of [pub, sub]) c.on('error', (e) => console.error('redis:', e.message));
    await Promise.all([pub.connect(), sub.connect()]);
    io.adapter(createAdapter(pub, sub));
  }

  // The same JWT the REST API uses authenticates the socket.
  io.use((socket, next) => {
    try {
      socket.data.user = jwt.verify(String(socket.handshake.auth?.token || ''), config.jwtAccessSecret);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { sub, role } = socket.data.user;
    socket.join(roomOf(role, sub));
    if (role === 'USER') socket.join('role:USER');
    for (const [event, fn] of handlers) {
      socket.on(event, async (payload, ack) => {
        try {
          const res = await fn(socket.data.user, payload);
          if (typeof ack === 'function') ack({ ok: true, ...(res || {}) });
        } catch (e) {
          if (typeof ack === 'function') ack({ ok: false, message: e.message });
        }
      });
    }
  });
  return io;
};
