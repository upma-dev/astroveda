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

// ---- presence: "online" is exactly the astrologer's Online switch, even when the app is closed ----
/** Tells every user app that an astrologer went online / offline, so lists update without polling. */
export const broadcastPresence = (id, isOnline) => { if (io) io.to('role:USER').emit('astrologer:presence', { id: String(id), isOnline }); };

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: config.frontendUrl.split(',').map((s) => s.trim()), credentials: true },
    pingInterval: 20000,
    pingTimeout: 20000,
  });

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
