import { apiClient } from '@/shared/lib/api/apiClient'

// Backend contract (read from the backend implementation, identity module):
// - POST /api/v1/auth/pms-login  body { idToken }  -> 200 { data: Me }, sets the
//   HttpOnly `krify_session` cookie. Public route; the request Origin must be an
//   allowed origin.
// - GET  /api/v1/me                                -> 200 { data: Me } or 401
// - POST /api/v1/auth/sign-out                     -> 204, clears the cookie
// Me = { user, organisation, organisationRole, permissions }.
// Errors: { error: { code, message, requestId, details? } }.
// There is no refresh token: the session is a server-side cookie session with
// idle and absolute expiry, so an expired session shows up as a 401.
// The base URL (`/api` in development, through the Vite proxy) comes from the
// shared client; the version segment is part of the path here.
export const AUTH_PATHS = Object.freeze({
  PMS_LOGIN: '/v1/auth/pms-login',
  ME: '/v1/me',
  SIGN_OUT: '/v1/auth/sign-out',
})

export class UnexpectedAuthResponseError extends Error {
  constructor() {
    super('The server returned an unexpected sign-in response.')
    this.name = 'UnexpectedAuthResponseError'
  }
}

// The only shape the app depends on; anything else is treated as a failure
// rather than an authenticated session.
function readMe(response) {
  const me = response?.data?.data
  if (
    !me ||
    typeof me !== 'object' ||
    typeof me.user?.id !== 'string' ||
    typeof me.user?.email !== 'string'
  ) {
    throw new UnexpectedAuthResponseError()
  }
  return me
}

/**
 * Exchanges a Google ID token for an application session. The token is sent
 * once, in the request body, and is not kept anywhere.
 */
export async function pmsLogin(idToken) {
  return readMe(await apiClient.post(AUTH_PATHS.PMS_LOGIN, { idToken }))
}

/** The signed-in user (and permissions), or a 401 error when there is no session. */
export async function fetchMe() {
  return readMe(await apiClient.get(AUTH_PATHS.ME))
}

/** Revokes the current session on the server and clears the cookie. */
export async function signOutRequest() {
  await apiClient.post(AUTH_PATHS.SIGN_OUT)
}
