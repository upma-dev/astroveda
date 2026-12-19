// One session per mode, so an admin, a user and a vendor can be signed in side by side in the same browser.
const KEYS = {
  admin: ['as_admin_token', 'as_admin_profile'],
  user: ['as_user_token', 'as_user_profile'],
  vendor: ['as_vendor_token', 'as_vendor_profile'],
  delivery: ['as_delivery_token', 'as_delivery_profile'],
}

export const LOGIN_PATH = { admin: '/admin/login', user: '/user/login', vendor: '/partner/login', delivery: '/delivery/login' }

export const getToken = (role = 'admin') => localStorage.getItem(KEYS[role][0])
export const isAuthenticated = (role = 'admin') => Boolean(getToken(role))

export const getProfile = (role = 'admin') => {
  try {
    return JSON.parse(localStorage.getItem(KEYS[role][1]) || 'null')
  } catch {
    return null
  }
}
export const getAdmin = () => getProfile('admin')

export const setSession = (token, profile, role = 'admin') => {
  localStorage.setItem(KEYS[role][0], token)
  localStorage.setItem(KEYS[role][1], JSON.stringify(profile))
  // after every login: the language screen first, then the free chat card
  if (role === 'user') {
    sessionStorage.setItem('as_ask_language', '1')
    sessionStorage.removeItem('as_free_chat_popup')
  }
}

export const updateProfile = (profile, role) => localStorage.setItem(KEYS[role][1], JSON.stringify(profile))

export const clearSession = (role = 'admin') => {
  window.dispatchEvent(new CustomEvent('as:logout', { detail: { role, auth: getToken(role) } }))
  localStorage.removeItem(KEYS[role][0])
  localStorage.removeItem(KEYS[role][1])
  // things remembered only for that person's visit: the next login starts fresh (and sees the free chat card again)
  if (role === 'user') for (const k of ['as_free_chat_popup', 'as_current_place', 'as_ask_language']) sessionStorage.removeItem(k)
}
