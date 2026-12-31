import axios from 'axios'
import { isAdminUser } from '../hooks/useCurrentUser'

const LIVE_API_URL = 'https://crm.securedapp.io/api'
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1'])

const isLocalHost = (hostname = '') => LOCAL_HOSTS.has(hostname.toLowerCase())

const normalizeApiUrl = (value) => {
  const raw = value ? value.trim() : ''
  if (!raw) return ''
  return raw.endsWith('/api') ? raw : `${raw.replace(/\/$/, '')}/api`
}

const getBaseApiUrl = () => {
  const browserHost = typeof window !== 'undefined' ? window.location.hostname : ''
  if (isLocalHost(browserHost)) return '/api'

  const configuredUrl = normalizeApiUrl(import.meta.env.VITE_API_URL || '')

  if (configuredUrl) {
    try {
      const configuredHost = new URL(configuredUrl).hostname
      if (!isLocalHost(configuredHost) && !configuredHost.includes('securedapp.in')) return configuredUrl
    } catch (_) {}
  }

  return LIVE_API_URL
}

const API = getBaseApiUrl()

export const api = axios.create({
  baseURL: API,
  withCredentials: true,
  timeout: 60000
})

// Request interceptor to attach X-Panel-Type header for session isolation
api.interceptors.request.use((config) => {
  try {
    const hasExplicitPanelHeader =
      Boolean(config.headers?.['X-Panel-Type']) ||
      Boolean(config.headers?.['x-panel-type']) ||
      Boolean(config.headers?.get?.('X-Panel-Type'))

    if (!hasExplicitPanelHeader) {
      const localUser = JSON.parse(localStorage.getItem('user') || 'null')
      if (localUser && localUser.role) {
        config.headers['X-Panel-Type'] = isAdminUser(localUser) ? 'admin' : 'team'
      }
    }
  } catch (_) {}
  return config
}, (error) => Promise.reject(error))

// Centralized safe GET request retry interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config } = error
    if (!config) return Promise.reject(error)
    config.retryCount = config.retryCount || 0
    // Only retry GET requests on network errors or 502/503/504 gateway errors
    const isRetryable = config.method === 'get' && error.code !== 'ERR_CANCELED' &&
      (!error.response || [502, 503, 504].includes(error.response.status))
    if (isRetryable && config.retryCount < 2) {
      config.retryCount += 1
      // Exponential backoff: 1s, 2s
      await new Promise((resolve) => setTimeout(resolve, config.retryCount * 1000))
      return api(config)
    }
    return Promise.reject(error)
  }
)

export const getGoogleAuthConfig = () => api.get('/auth/google-config')

export const loginWithGoogle = ({ credential, panelType }) =>
  api.post(
    '/auth/google',
    { credential, panelType },
    { headers: { 'X-Panel-Type': panelType === 'admin' ? 'admin' : 'team' } }
  )

export const getMe = () => api.get('/auth/me')
export const logout = () => api.post('/auth/logout')
export const permanentLogout = () => api.delete('/users/permanent-logout')
