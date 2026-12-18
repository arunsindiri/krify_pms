import axios, { AxiosError } from 'axios'
import { env } from '@/shared/config/env'
import { API_BASE_URL_MISSING_CODE } from '@/shared/lib/api/apiError'

const DEFAULT_TIMEOUT_MS = 15000

// The single shared Axios instance for all backend requests. Override the
// timeout, pass an AbortSignal, or send FormData per request via the normal
// Axios request config. No default Content-Type or auth headers.
//
// The backend session is an HttpOnly cookie. With a relative base URL (`/api`,
// through the dev proxy or a same-origin reverse proxy) the browser sends it
// by itself. With an absolute base URL (a separately deployed backend domain)
// the request is cross-origin, and the browser only sends and stores the cookie
// when credentials are enabled, so they are enabled exactly then. This also
// needs the backend to allow the frontend origin with credentials (it does:
// CORS_ORIGINS) and the two to be same-site, because the cookie is
// SameSite=Lax. Switching between the two setups is an environment change only.
const isAbsoluteBaseUrl = /^https?:\/\//i.test(env.apiBaseUrl)

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl || undefined,
  timeout: DEFAULT_TIMEOUT_MS,
  withCredentials: isAbsoluteBaseUrl,
})

// Without a base URL Axios would send a relative request to the dev server.
// Reject before anything is sent. The only interceptor: it is a guard, not
// plumbing, and responses are returned untouched.
apiClient.interceptors.request.use((config) => {
  if (!config.baseURL) {
    throw new AxiosError(
      'API base URL is not configured. Set VITE_API_BASE_URL before making API requests.',
      API_BASE_URL_MISSING_CODE,
      config,
    )
  }
  return config
})
