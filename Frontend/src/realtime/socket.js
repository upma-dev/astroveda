import { io } from 'socket.io-client'
import { getToken } from '@/core/auth/auth.store'

const sockets = {}

/** One shared socket per mode (admin / user / vendor), authenticated with that mode's JWT. */
export const getSocket = (role) => {
  if (!sockets[role]) {
    sockets[role] = io(import.meta.env.VITE_API_URL || window.location.origin, {
      auth: (cb) => cb({ token: getToken(role) }),
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 8000,
    })
  }
  return sockets[role]
}

export const closeSocket = (role) => {
  sockets[role]?.disconnect()
  delete sockets[role]
}

/** Emit and wait for the server's {ok} acknowledgement. */
export const emitAck = (socket, event, payload) =>
  new Promise((resolve, reject) => socket.timeout(8000).emit(event, payload, (err, res) => (err ? reject(err) : res?.ok ? resolve(res) : reject(new Error(res?.message || 'Failed')))))
