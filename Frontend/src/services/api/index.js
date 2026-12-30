import api, { apiError } from './axios'

const unwrap = (res) => res.data?.data

export { apiError }

export const authAPI = {
  login: (email, password) => api.post('/auth/admin/login', { email, password }).then(unwrap),
  // intent: 'login' (needs an existing account) or 'signup' (needs a number with no account)
  // accountType (partner app only): 'astrologer' or 'vendor', the two separate logins
  sendOtp: (phone, role, intent, accountType) => api.post('/auth/otp/send', { phone, role, intent, accountType }).then(unwrap),
  // submits the whole partner profile; the account is created only now
  registerPartner: (registrationToken, body) => api.post('/auth/partner/register', body, { headers: { Authorization: `Bearer ${registrationToken}` } }).then(unwrap),
  verifyOtp: (phone, role, otp, name, intent, accountType) => api.post('/auth/otp/verify', { phone, role, otp, name, intent, accountType }).then(unwrap),
}

/** Thin wrapper over the backend's generic list / create / update / delete / settings endpoints. */
export const adminAPI = {
  list: (path, params) => api.get(path, { params }).then(unwrap),
  create: (path, body) => api.post(path, body).then(unwrap),
  update: (path, id, body) => api.patch(`${path}/${id}`, body).then(unwrap),
  remove: (path, id) => api.delete(`${path}/${id}`).then(unwrap),
  request: (method, url, body) => api.request({ method, url, data: body }).then(unwrap),
  getSetting: (key) => api.get(`/admin/settings/${key}`).then(unwrap),
  putSetting: (key, value) => api.put(`/admin/settings/${key}`, value).then(unwrap),
}

/** Uploads one image (multipart) to `url` and returns its public path, e.g. /uploads/abc.jpg */
export const uploadImage = (file, url = '/admin/uploads', token) => {
  const body = new FormData()
  body.append('file', file)
  // `token`: the one-off registration token, for uploads before the account exists
  return api.post(url, body, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined).then(unwrap)
}

/** Uploads a short recording (the ring of the daily message) and returns { url }. */
export const uploadAudio = (file) => uploadImage(file, '/admin/uploads/audio')

/** Uploads a short video (up to 5 MB) and returns { url }. A phone's network can need more than the usual 20 seconds. */
export const uploadVideo = (file) => {
  const body = new FormData()
  body.append('file', file)
  return api.post('/admin/uploads/video', body, { timeout: 180000 }).then(unwrap)
}

export const publicAPI = {
  appConfig: () => api.get('/public/app-config').then(unwrap),
  signupConfig: () => api.get('/public/signup-config').then(unwrap),
  partnerSignup: () => api.get('/public/partner-signup').then(unwrap),
  partnerOptions: () => api.get('/public/partner-options').then(unwrap),
  legalList: (audience) => api.get('/public/legal', { params: { for: audience } }).then(unwrap),
  legalPage: (slug, audience) => api.get(`/public/legal/${slug}`, { params: { for: audience } }).then(unwrap),
  landing: () => api.get('/public/landing').then(unwrap),
}

// Components that ask for the same thing at the same moment share one request. Any change drops the list,
// so a read made after saving never gets an answer from before it.
const pending = new Map()
const sharedGet = (path, params) => {
  const key = `${path}?${JSON.stringify(params || {})}`
  if (!pending.has(key)) {
    const request = api.get(path, { params }).then(unwrap).finally(() => { if (pending.get(key) === request) pending.delete(key) })
    pending.set(key, request)
  }
  return pending.get(key)
}
const change = (request) => { pending.clear(); return request.then(unwrap) }

// User and vendor apps use the same helpers (the token is picked from the URL prefix).
export const appAPI = {
  get: sharedGet,
  post: (path, body, config) => change(api.post(path, body, config)), // config: e.g. a longer timeout
  patch: (path, body) => change(api.patch(path, body)),
  delete: (path, body) => change(api.delete(path, body ? { data: body } : undefined)),
}
