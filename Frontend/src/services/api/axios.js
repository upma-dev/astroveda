import axios from 'axios'
import { getToken, getRefreshToken, setTokens, clearSession, LOGIN_PATH } from '@/core/auth/auth.store'

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api/v1`,
  timeout: 20000,
})

// Which mode (admin / user / vendor) a request belongs to, from its URL prefix.
const roleOf = (url = '') => (url.startsWith('/admin') ? 'admin' : url.startsWith('/user') ? 'user' : url.startsWith('/vendor') ? 'vendor' : url.startsWith('/delivery') ? 'delivery' : null)

api.interceptors.request.use((config) => {
  const role = roleOf(config.url)
  const token = role && getToken(role)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// One renewal at a time per mode: requests that fail together all wait for the same new token.
const renewing = {}
/**
 * Swaps the refresh token for a new access token. Resolves with it, or null when the person has to log in again.
 * A server that cannot be reached is not a logout: that rejects, and the session stays.
 */
export const renewToken = (role) => {
  const refreshToken = getRefreshToken(role)
  if (!refreshToken) return Promise.resolve(null)
  renewing[role] ||= axios.post(`${api.defaults.baseURL}/auth/refresh`, { refreshToken }, { timeout: 20000 })
    .then((res) => {
      const { token, refreshToken: next } = res.data.data
      setTokens(role, token, next)
      return token
    })
    .catch((e) => { if (e.response && [400, 401, 403].includes(e.response.status)) return null; throw e })
    .finally(() => { delete renewing[role] })
  return renewing[role]
}

const signOut = (role) => {
  clearSession(role)
  if (!window.location.pathname.endsWith('/login')) window.location.assign(LOGIN_PATH[role])
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const config = error.config
    const role = roleOf(config?.url)
    if (error.response?.status !== 401 || !role) return Promise.reject(error)
    // the access token ran out: renew it quietly and repeat the request once
    if (!config._renewed) {
      config._renewed = true
      let token = null
      try { token = await renewToken(role) } catch { return Promise.reject(error) } // offline: stay signed in
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
        return api(config)
      }
    }
    signOut(role)
    return Promise.reject(error)
  }
)

export const apiError = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || (error?.code === 'ERR_NETWORK' ? 'Cannot reach the server' : error?.message) || fallback

export default api
