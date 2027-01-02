/**
 * Whole-page translation with Google's website translator, the same way as in Eqosy: no key and no AI tokens, and
 * every screen is covered, also new ones. Google receives the text on screen; put translate="no" on anything private.
 */
import { getToken } from '@/core/auth/auth.store'

export const LANGUAGES = [['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी'], ['gu', 'ગુજરાતી'], ['bn', 'বাংলা'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['pa', 'ਪੰਜਾਬੀ'], ['or', 'ଓଡ଼ିଆ'], ['as', 'অসমীয়া'], ['ur', 'اردو'], ['ne', 'नेपाली'], ['ar', 'العربية'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский'], ['zh-CN', '中文'], ['ja', '日本語']]
const BOX = 'google_translate_element'

// each panel has its own choice: an admin reading English does not change the user app in the same browser
const panel = () => {
  const path = window.location.pathname
  if (path.startsWith('/admin')) return 'admin'
  return /^\/(vendor|astrologer|partner)/.test(path) ? 'vendor' : 'user'
}
const keyOf = () => `as_lang_${panel()}`
const stored = () => localStorage.getItem(keyOf()) || (panel() === 'user' ? localStorage.getItem('as_lang') : '')
export const currentLanguage = () => stored() || 'en'
/** Props for a text from the server that may be in Hindi already (notifications): the page translator must not touch it then. */
export const keepHindi = (text) => (currentLanguage() === 'hi' && /[\u0900-\u097F]/.test(text || '') ? { translate: 'no' } : {})
export const hasChosenLanguage = () => Boolean(stored())

/** Google's cookie says what to translate into. English removes it, on every domain Google may have used. */
const applyCookie = () => {
  const code = currentLanguage()
  const host = window.location.hostname
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const d of domains) document.cookie = `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d && d.includes('.') ? `; domain=${d}` : ''}`
  if (code !== 'en') document.cookie = `googtrans=/en/${code}; path=/`
}

const account = (method, body) => {
  const token = getToken(panel())
  if (!token) return Promise.resolve(null)
  return fetch(`${import.meta.env.VITE_API_URL || ''}/api/v1/${panel()}/language`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) })
    .then((r) => (r.ok ? r.json() : null)).then((j) => j?.data || null).catch(() => null)
}

/** Saves the choice on this device and, when signed in, in the account. Does not reload. */
export const rememberLanguage = async (code) => {
  localStorage.setItem(keyOf(), code)
  localStorage.setItem(`${keyOf()}_unsaved`, '1') // chosen here: it must reach the account, not be replaced by it
  if (await account('PUT', { lang: code })) localStorage.removeItem(`${keyOf()}_unsaved`)
}

export const setLanguage = async (code) => {
  await rememberLanguage(code)
  applyCookie()
  window.location.reload()
}

let started = '' // the language the translator was started with
const start = () => {
  if (started) return
  started = currentLanguage()
  applyCookie()

  // Google moves text nodes React still owns: let React's removals and inserts survive that
  const { removeChild, insertBefore } = Node.prototype
  Node.prototype.removeChild = function (child) { return child.parentNode === this ? removeChild.call(this, child) : child }
  Node.prototype.insertBefore = function (node, ref) { return ref && ref.parentNode !== this ? node : insertBefore.call(this, node, ref) }

  // an <option> without a value sends its words: keep the English ones, or translated words would be saved
  const keepValues = () => document.querySelectorAll('option:not([value])').forEach((o) => o.setAttribute('value', o.textContent))
  keepValues()
  new MutationObserver(keepValues).observe(document.body, { childList: true, subtree: true })

  // hide the bar Google puts on top of the page
  const style = document.createElement('style')
  style.textContent = `body{top:0!important}.goog-te-banner-frame,body>.skiptranslate,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf{display:none!important}#${BOX}{position:fixed;left:-9999px;top:0}`
  document.head.appendChild(style)

  const box = document.createElement('div')
  box.id = BOX
  document.body.appendChild(box)
  window.googleTranslateElementInit = () => {
    new window.google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: LANGUAGES.map(([c]) => c).filter((c) => c !== 'en').join(','), autoDisplay: false }, BOX)
  }
  const script = document.createElement('script')
  script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
  script.async = true
  script.onerror = () => { started = ''; script.remove() } // offline: the app stays in English
  document.head.appendChild(script)
}

/** Takes the account's saved language (or sends this device's newer choice to it). True when the page has to reload. */
const sync = async () => {
  if (localStorage.getItem(`${keyOf()}_unsaved`)) {
    await rememberLanguage(currentLanguage())
    return false
  }
  const saved = (await account('GET'))?.lang
  if (!saved || saved === currentLanguage()) return false
  localStorage.setItem(keyOf(), saved)
  return true
}

/** Called by each panel's screens: shows them in that panel's language. */
export const startTranslating = async () => {
  applyCookie()
  // the translator of another panel is still on the page: only a reload changes it
  if (started && started !== currentLanguage()) window.location.reload()
  else if (await sync()) { applyCookie(); window.location.reload() } else if (currentLanguage() !== 'en') start()
  return () => {}
}
