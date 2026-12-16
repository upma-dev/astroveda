import axios from 'axios'
import { getToken, clearSession, LOGIN_PATH } from '@/core/auth/auth.store'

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

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const role = roleOf(error.config?.url)
    if (error.response?.status === 401 && role) {
      clearSession(role)
      if (!window.location.pathname.endsWith('/login')) window.location.assign(LOGIN_PATH[role])
    }
    return Promise.reject(error)
  }
)

export const apiError = (error, fallback = 'Something went wrong') =>
  error?.response?.data?.message || (error?.code === 'ERR_NETWORK' ? 'Cannot reach the server' : error?.message) || fallback

export default api
