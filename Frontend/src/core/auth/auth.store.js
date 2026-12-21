// One session per mode, so an admin, a user and a vendor can be signed in side by side in the same browser.
const KEYS = {
  admin: ['as_admin_token', 'as_admin_profile'],
  user: ['as_user_token', 'as_user_profile'],
  vendor: ['as_vendor_token', 'as_vendor_profile'],
  delivery: ['as_delivery_token', 'as_delivery_profile'],
}

export const LOGIN_PATH = { admin: '/admin/login', user: '/user/login', vendor: '/partner/login', delivery: '/delivery/login' }

export const getToken = (role = 'admin') => localStorage.getItem(KEYS[role][0])
// the long-lived key that renews the short access token without a new login
export const getRefreshToken = (role = 'admin') => localStorage.getItem(`as_${role}_refresh`)
export const setTokens = (role, token, refreshToken) => {
  localStorage.setItem(KEYS[role][0], token)
  if (refreshToken) localStorage.setItem(`as_${role}_refresh`, refreshToken)
}
export const isAuthenticated = (role = 'admin') => Boolean(getToken(role))

export const getProfile = (role = 'admin') => {
  try {
    return JSON.parse(localStorage.getItem(KEYS[role][1]) || 'null')
  } catch {
    return null
  }
}
export const getAdmin = () => getProfile('admin')

export const setSession = (token, profile, role = 'admin', refreshToken = '') => {
  localStorage.setItem(KEYS[role][0], token)
  if (refreshToken) localStorage.setItem(`as_${role}_refresh`, refreshToken)
  else localStorage.removeItem(`as_${role}_refresh`)
  localStorage.setItem(KEYS[role][1], JSON.stringify(profile))
  // after every login: the language screen first, then the free chat card
  if (role === 'user') {
    sessionStorage.setItem('as_ask_language', '1')
    sessionStorage.removeItem('as_free_chat_popup')
  }
}

export const updateProfile = (profile, role) => localStorage.setItem(KEYS[role][1], JSON.stringify(profile))

export const clearSession = (role = 'admin') => {
  // tell the server to forget the refresh token (best effort: signing out here never waits for it)
  const refreshToken = getRefreshToken(role)
  if (refreshToken) fetch(`${import.meta.env.VITE_API_URL || ''}/api/v1/auth/revoke`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }), keepalive: true }).catch(() => {})
  window.dispatchEvent(new CustomEvent('as:logout', { detail: { role, auth: getToken(role) } }))
  localStorage.removeItem(KEYS[role][0])
  localStorage.removeItem(KEYS[role][1])
  localStorage.removeItem(`as_${role}_refresh`)
  // things remembered only for that person's visit: the next login starts fresh (and sees the free chat card again)
  if (role === 'user') for (const k of ['as_free_chat_popup', 'as_current_place', 'as_ask_language']) sessionStorage.removeItem(k)
}
