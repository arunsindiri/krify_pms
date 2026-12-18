import { isAxiosError, isCancel } from 'axios'

export const API_ERROR_KINDS = {
  HTTP: 'http',
  NETWORK: 'network',
  TIMEOUT: 'timeout',
  CANCELED: 'canceled',
  CONFIGURATION: 'configuration',
  UNKNOWN: 'unknown',
}

// Code set on the AxiosError thrown by the API client when no base URL is set.
export const API_BASE_URL_MISSING_CODE = 'ERR_API_BASE_URL_MISSING'

// The development API proxy (vite.api-proxy.js) marks the errors it generates
// itself with this header. Only the two configuration codes are recognized, and
// only on a 503: a missing or invalid proxy target is a configuration failure
// (never retried). An unreachable backend (502) stays an ordinary HTTP error, so
// the bounded query retry policy applies. The proxy removes the header from
// upstream responses, so a backend cannot imitate it. Keep these values equal
// to DEV_PROXY_ERROR_HEADER and DEV_PROXY_ERRORS in vite.api-proxy.js (a test
// checks it).
export const DEV_PROXY_ERROR_HEADER = 'x-krify-dev-proxy'
const DEV_PROXY_CONFIGURATION_MESSAGES = {
  DEV_PROXY_TARGET_MISSING:
    'The development API proxy has no target. Set API_PROXY_TARGET in .env.local and restart the dev server.',
  DEV_PROXY_TARGET_INVALID:
    'API_PROXY_TARGET is not a valid backend origin. Fix it in .env.local and restart the dev server.',
}

const CONFIGURATION_CODES = new Set([
  API_BASE_URL_MISSING_CODE,
  'ERR_BAD_OPTION',
  'ERR_BAD_OPTION_VALUE',
  'ERR_INVALID_URL',
])

const FALLBACK_MESSAGE = 'An unexpected error occurred.'

/**
 * @typedef {object} NormalizedApiError
 * @property {'http'|'network'|'timeout'|'canceled'|'configuration'|'unknown'} kind
 * @property {string} message  Short, safe description (no payloads or request config).
 * @property {number} [status] HTTP status, only for `kind: 'http'`.
 * @property {string} [code]   Axios error code, when available.
 */

/**
 * Describes any error thrown by an API request in a small, predictable shape.
 * Call it explicitly where an error is handled; it never throws and never
 * mutates its input. Callers keep the original error for rethrowing, so Axios
 * rejection and cancellation semantics are preserved.
 *
 * Makes no assumption about a backend error body: response data is not read.
 *
 * @param {unknown} error
 * @returns {NormalizedApiError}
 */
export function normalizeApiError(error) {
  if (isCancel(error)) {
    return withCode(API_ERROR_KINDS.CANCELED, 'Request was canceled.', error)
  }

  if (isAxiosError(error)) {
    const { code, message, response } = error

    if (CONFIGURATION_CODES.has(code)) {
      return withCode(API_ERROR_KINDS.CONFIGURATION, message, error)
    }

    const proxyCode = response?.headers?.[DEV_PROXY_ERROR_HEADER]
    if (
      response?.status === 503 &&
      typeof proxyCode === 'string' &&
      Object.hasOwn(DEV_PROXY_CONFIGURATION_MESSAGES, proxyCode)
    ) {
      return {
        kind: API_ERROR_KINDS.CONFIGURATION,
        message: DEV_PROXY_CONFIGURATION_MESSAGES[proxyCode],
        code: proxyCode,
      }
    }

    if (response) {
      return {
        kind: API_ERROR_KINDS.HTTP,
        message: `Request failed with status ${response.status}.`,
        status: response.status,
        ...(code && { code }),
      }
    }

    if (isTimeout(code, message)) {
      return withCode(API_ERROR_KINDS.TIMEOUT, 'The request timed out.', error)
    }

    return withCode(API_ERROR_KINDS.NETWORK, 'A network error occurred.', error)
  }

  return {
    kind: API_ERROR_KINDS.UNKNOWN,
    message:
      error instanceof Error && error.message
        ? error.message
        : FALLBACK_MESSAGE,
  }
}

// Axios reports timeouts as ECONNABORTED ("timeout of Nms exceeded") or, with
// clarified timeout errors enabled, as ETIMEDOUT. A bare ECONNABORTED without
// "timeout" in its message is a different abort, not a timeout.
function isTimeout(code, message) {
  return (
    code === 'ETIMEDOUT' ||
    (code === 'ECONNABORTED' && /timeout/i.test(message ?? ''))
  )
}

function withCode(kind, message, error) {
  return { kind, message, ...(error.code && { code: error.code }) }
}

/**
 * The backend error code of an HTTP error (`{ error: { code } }`), or
 * undefined. Only a plain upper-case code is accepted, so a response cannot
 * inject arbitrary text or object keys into user-facing lookups.
 */
export function getBackendErrorCode(error) {
  if (!isAxiosError(error)) return undefined
  const code = error.response?.data?.error?.code
  return typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(code)
    ? code
    : undefined
}
