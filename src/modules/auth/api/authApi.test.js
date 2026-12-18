// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/apiClient'
import {
  AUTH_PATHS,
  UnexpectedAuthResponseError,
  fetchMe,
  pmsLogin,
  signOutRequest,
} from './authApi'

const ME = { user: { id: 'u', email: 'a@b.test' }, permissions: [] }

afterEach(() => vi.restoreAllMocks())

describe('auth API (contract: identity module of the backend)', () => {
  it('uses the confirmed versioned paths', () => {
    expect(AUTH_PATHS).toEqual({
      PMS_LOGIN: '/v1/auth/pms-login',
      ME: '/v1/me',
      SIGN_OUT: '/v1/auth/sign-out',
    })
  })

  it('posts only { idToken } to pms-login and returns the user from { data }', async () => {
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: { data: ME } })
    await expect(pmsLogin('google-credential')).resolves.toEqual(ME)
    expect(post).toHaveBeenCalledTimes(1)
    expect(post).toHaveBeenCalledWith('/v1/auth/pms-login', {
      idToken: 'google-credential',
    })
  })

  it('reads the current user from GET /me', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: { data: ME } })
    await expect(fetchMe()).resolves.toEqual(ME)
    expect(get).toHaveBeenCalledWith('/v1/me')
  })

  it.each([
    ['no body', {}],
    ['no data', { data: {} }],
    ['a non-object user', { data: { data: { user: 'x' } } }],
    ['no user id', { data: { data: { user: { email: 'a@b.test' } } } }],
    ['no user email', { data: { data: { user: { id: 'u' } } } }],
  ])(
    'rejects an unexpected response (%s) instead of treating it as signed in',
    async (_name, response) => {
      vi.spyOn(apiClient, 'post').mockResolvedValue(response)
      await expect(pmsLogin('t')).rejects.toBeInstanceOf(
        UnexpectedAuthResponseError,
      )
      vi.spyOn(apiClient, 'get').mockResolvedValue(undefined)
      await expect(fetchMe()).rejects.toBeInstanceOf(
        UnexpectedAuthResponseError,
      )
    },
  )

  it('signs out with POST /auth/sign-out', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 })
    await expect(signOutRequest()).resolves.toBeUndefined()
    expect(post).toHaveBeenCalledWith('/v1/auth/sign-out')
  })

  it('propagates request errors unchanged', async () => {
    const failure = new Error('boom')
    vi.spyOn(apiClient, 'post').mockRejectedValue(failure)
    await expect(pmsLogin('t')).rejects.toBe(failure)
  })
})
