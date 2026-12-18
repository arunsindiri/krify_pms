import { isAxiosError } from 'axios'
import {
  API_ERROR_KINDS,
  getBackendErrorCode,
  normalizeApiError,
} from '@/shared/lib/api/apiError'
import { UnexpectedAuthResponseError } from '@/modules/auth/api/authApi'

// User-safe sign-in messages, keyed by the backend error code
// (`{ error: { code } }`). The backend's own message is never shown.
const MESSAGES_BY_CODE = {
  INVALID_ID_TOKEN:
    'Your Google sign-in has expired or is not valid. Please try again.',
  DOMAIN_NOT_ALLOWED: 'Only Krify Google Workspace accounts can sign in.',
  EMAIL_NOT_VERIFIED:
    'The email address of this Google account is not verified.',
  USER_DEACTIVATED:
    'This account has been deactivated. Contact your administrator.',
  USER_NOT_ACTIVE: 'This account is not active. Contact your administrator.',
  USER_NOT_FOUND:
    'This account is not registered. Contact your administrator to be added.',
  IDENTITY_CONFLICT:
    'This email is already linked to another Google account. Contact your administrator.',
  CSRF_REJECTED:
    'Sign-in was blocked because this address is not an allowed origin for the server.',
  RATE_LIMITED:
    'Too many sign-in attempts. Please wait a moment and try again.',
  OIDC_NOT_CONFIGURED:
    'Google sign-in is not set up on the server yet. Contact the backend team.',
  GOOGLE_UNAVAILABLE:
    'Google sign-in is temporarily unavailable. Please try again shortly.',
}

const GENERIC_MESSAGE = 'Sign-in failed. Please try again.'

/**
 * Turns any sign-in failure into text that is safe to show: no stack trace,
 * token, request data or raw server message.
 */
export function describeSignInError(error) {
  if (error instanceof UnexpectedAuthResponseError) {
    return 'The server returned an unexpected response. Please try again or contact your administrator.'
  }
  const code = getBackendErrorCode(error)
  if (code && Object.hasOwn(MESSAGES_BY_CODE, code))
    return MESSAGES_BY_CODE[code]

  const { kind, status } = normalizeApiError(error)
  if (kind === API_ERROR_KINDS.NETWORK) {
    return 'Cannot reach the server. Check your connection and try again.'
  }
  if (kind === API_ERROR_KINDS.TIMEOUT) {
    return 'The server took too long to respond. Please try again.'
  }
  if (kind === API_ERROR_KINDS.CONFIGURATION) {
    return 'The application is not connected to the server (configuration problem).'
  }
  if (kind === API_ERROR_KINDS.HTTP && status >= 500) {
    return 'The server is unavailable right now. Please try again shortly.'
  }
  return GENERIC_MESSAGE
}

/** True for a 401 from the API: there is no valid session. */
export function isUnauthorizedError(error) {
  return isAxiosError(error) && error.response?.status === 401
}
