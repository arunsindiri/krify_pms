import { AxiosError } from 'axios'

// Response helpers of the development fixture backend: answers shaped like the
// backend's (envelopes, errors, cursor pages), built for an Axios adapter.

export function fail(config, status, code, message, details) {
  const response = {
    status,
    statusText: String(status),
    headers: {},
    config,
    data: {
      error: {
        code,
        message,
        requestId: 'preview-request',
        ...(details ? { details } : {}),
      },
    },
  }
  return Promise.reject(
    new AxiosError(
      message,
      status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
      config,
      null,
      response,
    ),
  )
}

// Answers are copies, as a JSON response would be: callers (and the query
// cache) must never share objects with the fixture's own records.
export const ok = (config, data, status = 200, headers = {}) =>
  Promise.resolve({
    status,
    statusText: 'OK',
    headers,
    config,
    data: data === undefined ? undefined : JSON.parse(JSON.stringify(data)),
  })

export const page = (items, offset, limit, total) => ({
  data: items,
  page: {
    hasMore: offset + limit < total,
    nextCursor: offset + limit < total ? btoa(String(offset + limit)) : null,
  },
})

/** The version in an `If-Match: "<n>"` header, or null when missing. */
export function ifMatchVersion(config) {
  const raw = config.headers?.get?.('If-Match') ?? config.headers?.['If-Match']
  const parsed = Number(String(raw ?? '').replace(/[^0-9]/g, ''))
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}
