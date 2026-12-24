import { io } from 'socket.io-client'
import { getToken } from '@/core/auth/auth.store'

const sockets = {}

/** One shared socket per mode (admin / user / vendor), authenticated with that mode's JWT. */
export const getSocket = (role) => {
  if (!sockets[role]) {
    sockets[role] = io(import.meta.env.VITE_API_URL || window.location.origin, {
      auth: (cb) => cb({ token: getToken(role) }),
      transports: ['websocket'],
      reconnectionDelayMax: 8000,
    })
  }
  return sockets[role]
}

/** Runs `fn` when a lost connection comes back (not on the first connect). Returns the function that stops listening. */
export const onReconnect = (socket, fn) => {
  let lost = false
  const down = () => { lost = true }
  const up = () => { if (lost) { lost = false; fn() } }
  socket.on('disconnect', down); socket.on('connect_error', down); socket.on('connect', up)
  return () => { socket.off('disconnect', down); socket.off('connect_error', down); socket.off('connect', up) }
}

export const closeSocket = (role) => {
  sockets[role]?.disconnect()
  delete sockets[role]
}

/** Emit and wait for the server's {ok} acknowledgement. */
export const emitAck = (socket, event, payload) =>
  new Promise((resolve, reject) => socket.timeout(8000).emit(event, payload, (err, res) => (err ? reject(err) : res?.ok ? resolve(res) : reject(new Error(res?.message || 'Failed')))))
