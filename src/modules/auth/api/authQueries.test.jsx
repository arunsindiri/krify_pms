import { QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/apiClient'
import { ME, httpError, makeQueryClient } from '@/modules/auth/testUtils'
import {
  ME_QUERY_KEY,
  useCurrentUser,
  usePmsLogin,
  useSignOut,
} from './authQueries'

afterEach(() => vi.restoreAllMocks())

const wrapperFor = (client) =>
  function Wrapper({ children }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }

describe('useCurrentUser', () => {
  it('returns the signed-in user', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: ME } })
    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: wrapperFor(makeQueryClient()),
    })
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.me).toEqual(ME))
    expect(result.current.isError).toBe(false)
  })

  it('treats a 401 as "no session", not as an error', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      httpError(401, 'UNAUTHENTICATED'),
    )
    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: wrapperFor(makeQueryClient()),
    })
    await waitFor(() => expect(result.current.me).toBeNull())
    expect(result.current.isError).toBe(false)
  })

  it('reports a server failure as an error, never as signed out', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(httpError(500))
    const { result } = renderHook(() => useCurrentUser(), {
      wrapper: wrapperFor(makeQueryClient()),
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.me).toBeUndefined()
  })
})

describe('usePmsLogin', () => {
  it('sends the credential once and stores the returned user as the session', async () => {
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: { data: ME } })
    const client = makeQueryClient()
    const { result } = renderHook(() => usePmsLogin(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signIn('credential-1'))
    await waitFor(() => expect(client.getQueryData(ME_QUERY_KEY)).toEqual(ME))
    expect(post).toHaveBeenCalledWith('/v1/auth/pms-login', {
      idToken: 'credential-1',
    })
    expect(result.current.errorMessage).toBe('')
  })

  it('shows a safe message when the backend refuses, and keeps the user signed out', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      httpError(403, 'DOMAIN_NOT_ALLOWED'),
    )
    const client = makeQueryClient()
    const { result } = renderHook(() => usePmsLogin(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signIn('c'))
    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/Krify Google Workspace/),
    )
    expect(client.getQueryData(ME_QUERY_KEY)).toBeUndefined()
    act(() => result.current.clearError())
    expect(result.current.errorMessage).toBe('')
  })

  it('ignores a second credential while one is being submitted', async () => {
    let finish
    const post = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const { result } = renderHook(() => usePmsLogin(), {
      wrapper: wrapperFor(makeQueryClient()),
    })
    act(() => result.current.signIn('first'))
    await waitFor(() => expect(result.current.isSigningIn).toBe(true))
    act(() => result.current.signIn('second'))
    expect(post).toHaveBeenCalledTimes(1)
    await act(async () => finish({ data: { data: ME } }))
    await waitFor(() => expect(result.current.isSigningIn).toBe(false))
  })

  it('does not keep the credential in the mutation cache after it settles', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      httpError(401, 'INVALID_ID_TOKEN'),
    )
    const client = makeQueryClient()
    const { result } = renderHook(() => usePmsLogin(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signIn('secret-credential'))
    await waitFor(() => expect(result.current.errorMessage).not.toBe(''))
    await waitFor(() => {
      const kept = client
        .getMutationCache()
        .getAll()
        .map((m) => JSON.stringify(m.state.variables ?? null))
        .join('')
      expect(kept).not.toContain('secret-credential')
    })
  })

  it('treats an unexpected success body as a failure', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { nope: true } })
    const client = makeQueryClient()
    const { result } = renderHook(() => usePmsLogin(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signIn('c'))
    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/unexpected response/),
    )
    expect(client.getQueryData(ME_QUERY_KEY)).toBeUndefined()
  })
})

describe('useSignOut', () => {
  it('signs out on the server, then clears every cached query and the session', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 })
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    client.setQueryData(['projects'], [1, 2])
    const { result } = renderHook(() => useSignOut(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signOut())
    await waitFor(() => expect(client.getQueryData(ME_QUERY_KEY)).toBeNull())
    expect(post).toHaveBeenCalledWith('/v1/auth/sign-out')
    expect(client.getQueryData(['projects'])).toBeUndefined()
  })

  it('counts a 401 as already signed out', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(httpError(401))
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    const { result } = renderHook(() => useSignOut(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signOut())
    await waitFor(() => expect(client.getQueryData(ME_QUERY_KEY)).toBeNull())
  })

  it('stays signed in and says so when the server cannot be reached', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(httpError(503))
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    const { result } = renderHook(() => useSignOut(), {
      wrapper: wrapperFor(client),
    })
    act(() => result.current.signOut())
    await waitFor(() =>
      expect(result.current.errorMessage).toMatch(/Could not sign out/),
    )
    expect(client.getQueryData(ME_QUERY_KEY)).toEqual(ME)
    act(() => result.current.clearError())
    expect(result.current.errorMessage).toBe('')
  })
})
