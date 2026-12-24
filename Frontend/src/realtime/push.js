// Registers this device for phone / desktop notifications. The Firebase library is loaded only when it is needed.
import { firebaseConfig, vapidKey } from '@/config/firebase'
import { appAPI } from '@/services/api'
import { partnerBase } from '@/shared/utils/partnerBase'

const KEY = 'as_push_token'
const API = `${import.meta.env.VITE_API_URL || ''}/api/v1`

// a web push public key is 65 bytes (87 letters, starting with B); a wrong copy would only give the person a browser error
const keyLooksRight = /^B[A-Za-z0-9_-]{86}$/.test(vapidKey)
if (!keyLooksRight) console.warn('Notifications are off: the Web Push key in config/firebase.js is incomplete.')

export const pushSupported = () => keyLooksRight && typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && window.isSecureContext

// a device registered with an earlier Firebase project keeps a subscription made with the old key: drop it, or nothing arrives
const dropOldSubscription = async (worker) => {
  const sub = await worker.pushManager.getSubscription()
  const used = sub?.options?.applicationServerKey
  if (used && btoa(String.fromCharCode(...new Uint8Array(used))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== vapidKey) await sub.unsubscribe()
}

/** Saves this device for the signed-in person. Permission must already be granted. */
export const registerPush = async (role) => {
  const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  if (!(await isSupported())) throw new Error('This browser cannot receive notifications')
  const app = getApps()[0] || initializeApp(firebaseConfig)
  await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const worker = await navigator.serviceWorker.ready
  await dropOldSubscription(worker)
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: worker })
  await appAPI.post(`/${role}/push-token`, { token, base: role === 'vendor' ? partnerBase() : '' })
  localStorage.setItem(KEY, token)
}

/** Asks for permission (call from a button tap) and registers. */
export const enablePush = async (role) => {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings.')
  try {
    await registerPush(role)
  } catch (e) {
    console.warn('push:', e) // the technical reason is for us, not for the person
    throw new Error('Notifications could not be turned on right now. Please try again later.')
  }
}

// logging out stops this device getting that person's notifications
window.addEventListener('as:logout', ({ detail }) => {
  const token = localStorage.getItem(KEY)
  if (token && detail.auth) fetch(`${API}/${detail.role}/push-token`, { method: 'DELETE', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${detail.auth}` }, body: JSON.stringify({ token }) }).catch(() => {})
})
