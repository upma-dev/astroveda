import { isAuthenticated } from '@/core/auth/auth.store'

/**
 * An app that was closed completely opens on its home page, not on the page it was closed on (the phone brings that one back).
 * The page stays when it is only refreshed, when the person comes back from another app, and when a link or a notification
 * opened it. A normal browser tab and the admin panel are left alone.
 */
const PLACE = 'as_last_place' // the page on screen, kept on every move
const AWAY = 'as_app_away' // when the app went to the background; removed as soon as the person is back
const OPEN = 'as_app_open' // this visit; the phone usually drops it with the app
const LEFT = 'as_app_left' // the page before this one ended by itself (refresh, link). Missing: it was closed. AWAY alone can be lost, the phone saves it late
const NOTICE = '#notice' // put on the address by firebase-messaging-sw.js
const RUNNING = 30 * 60_000 // a chat or call that may still be going on is opened again

const HOMES = [['/user', '/user/astrology', 'user'], ['/astrologer', '/astrologer', 'vendor'], ['/vendor', '/vendor', 'vendor']]
const areaOf = (path) => HOMES.find(([start]) => path === start || path.startsWith(`${start}/`))

// the installed app, or the mobile app that shows this site inside itself
const inApp = () => {
  const ua = navigator.userAgent
  return ['standalone', 'fullscreen', 'minimal-ui'].some((m) => window.matchMedia(`(display-mode: ${m})`).matches)
    || navigator.standalone === true || /; wv\)/.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua))
    || Boolean(window.ReactNativeWebView || window.flutter_inappwebview || window.Capacitor) || document.referrer.startsWith('android-app://')
}

export const rememberPlace = (place) => { try { localStorage.setItem(PLACE, place) } catch { /* private mode */ } }

const homeFor = ({ pathname, search, hash }) => {
  const last = localStorage.getItem(PLACE) || ''
  const away = Number(localStorage.getItem(AWAY) || 0)
  const closed = away || !sessionStorage.getItem(OPEN) || !sessionStorage.getItem(LEFT)
  if (hash === NOTICE || document.wasDiscarded || !closed || !inApp()) return ''

  // the app starts on the website's front page: someone who is signed in goes to the home page of their own panel
  if (pathname === '/') {
    const area = areaOf(last) || HOMES[0]
    return isAuthenticated(area[2]) ? area[1] : ''
  }
  const area = areaOf(pathname)
  if (!area || !isAuthenticated(area[2]) || pathname.endsWith('/login')) return ''
  // brought back by the phone, or opened again by the mobile app at the address it kept. Any other address is a link.
  const type = performance.getEntriesByType('navigation')[0]?.type
  if (type === 'navigate' && pathname + search !== last) return ''
  if (/\/(chat|call)\//.test(pathname) && away && Date.now() - away < RUNNING) return ''
  return area[1]
}

/** Call once, before the first screen is drawn. */
export const startFresh = () => {
  try {
    const home = homeFor(window.location)
    if (home) {
      for (const k of ['as_splash_seen', 'as_user_section']) sessionStorage.removeItem(k)
      window.history.replaceState(null, '', home)
    } else if (window.location.hash === NOTICE) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    sessionStorage.setItem(OPEN, '1')
    sessionStorage.removeItem(LEFT)
    localStorage.removeItem(AWAY)
  } catch { return } // private mode: nothing can be remembered

  // a refresh or a link hides the page too, but tells so first (pagehide); an app being closed is hidden before that
  let leaving = false
  window.addEventListener('pagehide', () => { leaving = true; sessionStorage.setItem(LEFT, '1') })
  window.addEventListener('pageshow', () => { leaving = false; sessionStorage.removeItem(LEFT); if (!document.hidden) localStorage.removeItem(AWAY) })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) localStorage.removeItem(AWAY)
    else if (!leaving && inApp()) localStorage.setItem(AWAY, String(Date.now()))
  })
}
