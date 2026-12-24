import { useEffect, useState } from 'react'
import { publicAPI } from '@/services/api'

// Fallbacks while loading (or if the API is unreachable) so the login screens never look empty.
const FALLBACK = {
  userLoginImages: ['/seed/store/yearly-horoscope.jpg', '/seed/store/navagraha-puja.jpg', '/seed/store/deep-daan.jpg'],
  vendorLoginImage: '/seed/store/blue-sapphire.jpg',
  astrologerLoginImage: '/seed/signup/gender.jpg',
  theme: {},
  slider: { autoplay: true, autoplaySeconds: 4.5 },
  deliveryLogin: { photo: '/seed/brand/delivery-rider.jpg', badge: 'Delivery', headingTop: 'Deliver orders', headingGold: 'in your own area', welcome: 'Log in', showSteps: true, allowSignup: true },
}

let cache = null // shared by every screen so colours do not flash on each page change
let inflight = null
let readAt = 0
const FRESH_MS = 60_000 // the admin's changes show up within a minute
const load = () => (cache && Date.now() - readAt < FRESH_MS ? Promise.resolve(cache) : (inflight ||= publicAPI.appConfig().then((c) => {
  cache = { ...FALLBACK, ...c }
  readAt = Date.now()
  if (c?.logos?.favicon) document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => { l.href = c.logos.favicon })
  return cache
}).finally(() => { inflight = null })))

/** App-wide settings from Admin > Global > App customization: login images, colours, slider behaviour. */
export default function useAppConfig() {
  const [config, setConfig] = useState(cache || FALLBACK)
  useEffect(() => {
    let alive = true
    load().then((c) => alive && setConfig(c)).catch(() => {})
    return () => { alive = false }
  }, [])
  return config
}
