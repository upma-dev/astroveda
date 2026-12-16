// Registers this device for phone / desktop notifications. The Firebase library is loaded only when it is needed.
import { firebaseConfig, vapidKey } from '@/config/firebase'
import { appAPI } from '@/services/api'
import { partnerBase } from '@/shared/utils/partnerBase'

const KEY = 'as_push_token'
const API = `${import.meta.env.VITE_API_URL || ''}/api/v1`

export const pushSupported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && window.isSecureContext

/** Saves this device for the signed-in person. Permission must already be granted. */
export const registerPush = async (role) => {
  const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  if (!(await isSupported())) throw new Error('This browser cannot receive notifications')
  const app = getApps()[0] || initializeApp(firebaseConfig)
  await navigator.serviceWorker.register('/firebase-messaging-sw.js')
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: await navigator.serviceWorker.ready })
  await appAPI.post(`/${role}/push-token`, { token, base: role === 'vendor' ? partnerBase() : '' })
  localStorage.setItem(KEY, token)
}

/** Asks for permission (call from a button tap) and registers. */
export const enablePush = async (role) => {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings.')
  await registerPush(role)
}

// logging out stops this device getting that person's notifications
window.addEventListener('as:logout', ({ detail }) => {
  const token = localStorage.getItem(KEY)
  if (token && detail.auth) fetch(`${API}/${detail.role}/push-token`, { method: 'DELETE', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${detail.auth}` }, body: JSON.stringify({ token }) }).catch(() => {})
})
