// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { UnexpectedAuthResponseError } from '@/modules/auth/api/authApi'
import { describeSignInError, isUnauthorizedError } from './signInError'

function httpError(status, body) {
  return new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: body,
    headers: {},
  })
}
const withCode = (status, code) =>
  httpError(status, {
    error: { code, message: 'server-side text', requestId: 'req-1' },
  })

describe('describeSignInError', () => {
  it.each([
    [401, 'INVALID_ID_TOKEN', /expired or is not valid/],
    [403, 'DOMAIN_NOT_ALLOWED', /Krify Google Workspace/],
    [403, 'EMAIL_NOT_VERIFIED', /not verified/],
    [403, 'USER_DEACTIVATED', /deactivated/],
    [403, 'USER_NOT_ACTIVE', /not active/],
    [404, 'USER_NOT_FOUND', /not registered/],
    [409, 'IDENTITY_CONFLICT', /another Google account/],
    [403, 'CSRF_REJECTED', /allowed origin/],
    [429, 'RATE_LIMITED', /Too many sign-in attempts/],
    [503, 'OIDC_NOT_CONFIGURED', /not set up on the server/],
    [503, 'GOOGLE_UNAVAILABLE', /temporarily unavailable/],
  ])('maps %s %s to a user-safe message', (status, code, pattern) => {
    expect(describeSignInError(withCode(status, code))).toMatch(pattern)
  })

  it('never shows the backend message, request id or token-like data', () => {
    const text = describeSignInError(withCode(401, 'INVALID_ID_TOKEN'))
    expect(text).not.toMatch(/server-side text|req-1/)
    expect(describeSignInError(withCode(500, 'SOMETHING_NEW'))).not.toMatch(
      /SOMETHING_NEW|server-side/,
    )
  })

  it('describes transport and server failures without codes', () => {
    expect(
      describeSignInError(new AxiosError('Network Error', 'ERR_NETWORK')),
    ).toMatch(/Cannot reach the server/)
    expect(
      describeSignInError(new AxiosError('timeout', 'ECONNABORTED')),
    ).toMatch(/too long/)
    expect(
      describeSignInError(
        new AxiosError('no base', 'ERR_API_BASE_URL_MISSING'),
      ),
    ).toMatch(/not connected to the server/)
    expect(describeSignInError(httpError(502, undefined))).toMatch(
      /unavailable right now/,
    )
    expect(describeSignInError(httpError(400, undefined))).toBe(
      'Sign-in failed. Please try again.',
    )
    expect(describeSignInError('weird')).toBe(
      'Sign-in failed. Please try again.',
    )
  })

  it('describes an unexpected response shape', () => {
    expect(describeSignInError(new UnexpectedAuthResponseError())).toMatch(
      /unexpected response/,
    )
  })
})

describe('isUnauthorizedError', () => {
  it('is true only for a 401 HTTP error', () => {
    expect(isUnauthorizedError(httpError(401, undefined))).toBe(true)
    expect(isUnauthorizedError(httpError(403, undefined))).toBe(false)
    expect(isUnauthorizedError(new Error('x'))).toBe(false)
  })
})
