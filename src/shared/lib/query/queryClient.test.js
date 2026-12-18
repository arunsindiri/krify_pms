// @vitest-environment node
import {
  CancelledError,
  MutationObserver,
  QueryObserver,
  focusManager,
  onlineManager,
} from '@tanstack/react-query'
import { AxiosError, CanceledError } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@/shared/lib/query/queryClient'
import { apiClient } from '@/shared/lib/api/apiClient'
import { normalizeApiError } from '@/shared/lib/api/apiError'

// The production queryClient singleton is tested as configured. Every test
// uses its own query keys and the cache is cleared afterwards. Requests go
// through the real apiClient with controlled per-request adapters (simulated
// transport), and `retryDelay: 0` is a per-query override that only removes
// the wait between attempts.

const BASE_URL = 'https://backend.test'

afterEach(() => {
  vi.useRealTimers()
  focusManager.setFocused(undefined)
  onlineManager.setOnline(true)
  queryClient.clear()
})

let keyCounter = 0
const nextKey = (name) => ['query-client-test', name, ++keyCounter]

const failWith = (make) => async (config) => {
  throw make(config)
}
const http = (status) => (config) =>
  new AxiosError('failed', 'ERR_BAD_RESPONSE', config, null, {
    status,
    data: {},
    headers: {},
    config,
  })
const network = (config) =>
  new AxiosError('Network Error', 'ERR_NETWORK', config)
const timeout = (config) =>
  new AxiosError('timeout of 15000ms exceeded', 'ECONNABORTED', config)

function request(adapter, extra = {}) {
  return ({ signal }) =>
    apiClient.get('/things', { baseURL: BASE_URL, adapter, signal, ...extra })
}

// Resolves once the observer has finished fetching (including any retry).
function settle(options) {
  const observer = new QueryObserver(queryClient, {
    retryDelay: 0,
    ...options,
  })
  return new Promise((resolve) => {
    const unsubscribe = observer.subscribe((result) => {
      if (result.status !== 'pending' && !result.isFetching) {
        unsubscribe()
        resolve(result)
      }
    })
  })
}

async function attemptsFor(make, extra = {}) {
  let attempts = 0
  const adapter = failWith(make)
  const result = await settle({
    queryKey: nextKey('attempts'),
    queryFn: (context) => {
      attempts++
      return request(adapter, extra)(context)
    },
  })
  return { attempts, result }
}

describe('queryClient configuration', () => {
  it('uses the approved query and mutation defaults', () => {
    const { queries, mutations } = queryClient.getDefaultOptions()
    expect(queries.staleTime).toBe(60 * 1000)
    expect(queries.gcTime).toBe(5 * 60 * 1000)
    expect(queries.refetchOnWindowFocus).toBe(true)
    expect(queries.refetchOnReconnect).toBe(true)
    expect(typeof queries.retry).toBe('function')
    expect(mutations.retry).toBe(false)
  })

  it('does not configure polling or throw query errors into boundaries', () => {
    const { queries } = queryClient.getDefaultOptions()
    expect(queries.refetchInterval).toBeUndefined()
    expect(queries.throwOnError).toBeUndefined()
  })

  it('lets a query override a default', async () => {
    const queryKey = nextKey('override')
    await queryClient.fetchQuery({
      queryKey,
      queryFn: async () => 1,
      gcTime: 1234,
    })
    expect(queryClient.getQueryCache().find({ queryKey }).gcTime).toBe(1234)
  })
})

describe('caching', () => {
  it('caches a result and reuses fresh data without another request', async () => {
    const queryKey = nextKey('cache')
    const queryFn = vi.fn(async () => 'value')
    const first = await queryClient.fetchQuery({ queryKey, queryFn })
    const second = await queryClient.fetchQuery({ queryKey, queryFn })
    expect(first).toBe('value')
    expect(second).toBe('value')
    expect(queryFn).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(queryKey)).toBe('value')
  })

  it('refetches once the default 60 s freshness window has passed', async () => {
    vi.useFakeTimers()
    const queryKey = nextKey('stale-default')
    const queryFn = vi.fn(async () => 'value')
    await queryClient.fetchQuery({ queryKey, queryFn })

    vi.advanceTimersByTime(59_000)
    await queryClient.fetchQuery({ queryKey, queryFn })
    expect(queryFn).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(2_000)
    await queryClient.fetchQuery({ queryKey, queryFn })
    expect(queryFn).toHaveBeenCalledTimes(2)
  })

  it('honours a query-specific staleTime', async () => {
    vi.useFakeTimers()
    const queryKey = nextKey('stale-override')
    const queryFn = vi.fn(async () => 'value')
    await queryClient.fetchQuery({ queryKey, queryFn, staleTime: 100 })
    vi.advanceTimersByTime(101)
    await queryClient.fetchQuery({ queryKey, queryFn, staleTime: 100 })
    expect(queryFn).toHaveBeenCalledTimes(2)
  })

  it('shares one request between concurrent fetches of the same key', async () => {
    const queryKey = nextKey('dedupe')
    const queryFn = vi.fn(async () => 'value')
    await Promise.all([
      queryClient.fetchQuery({ queryKey, queryFn }),
      queryClient.fetchQuery({ queryKey, queryFn }),
      queryClient.fetchQuery({ queryKey, queryFn }),
    ])
    expect(queryFn).toHaveBeenCalledTimes(1)
  })

  it('refetches an active query when it is invalidated', async () => {
    const queryKey = nextKey('invalidate')
    let calls = 0
    const observer = new QueryObserver(queryClient, {
      queryKey,
      queryFn: async () => ++calls,
    })
    let latest
    const unsubscribe = observer.subscribe((result) => {
      latest = result
    })
    await vi.waitFor(() => expect(latest?.data).toBe(1))

    await queryClient.invalidateQueries({ queryKey })
    await vi.waitFor(() => expect(latest.data).toBe(2))
    unsubscribe()
  })
})

describe('refetching', () => {
  it('refetches a stale active query when the window regains focus', async () => {
    queryClient.mount() // what QueryClientProvider does; mount/unmount are reference-counted
    try {
      const queryKey = nextKey('focus')
      let calls = 0
      const observer = new QueryObserver(queryClient, {
        queryKey,
        queryFn: async () => ++calls,
        staleTime: 0,
      })
      const unsubscribe = observer.subscribe(() => {})
      await vi.waitFor(() => expect(calls).toBe(1))

      focusManager.setFocused(false)
      focusManager.setFocused(true)
      await vi.waitFor(() => expect(calls).toBe(2))
      unsubscribe()
    } finally {
      queryClient.unmount()
    }
  })

  it('refetches a stale active query when the connection returns', async () => {
    queryClient.mount()
    try {
      const queryKey = nextKey('reconnect')
      let calls = 0
      const observer = new QueryObserver(queryClient, {
        queryKey,
        queryFn: async () => ++calls,
        staleTime: 0,
      })
      const unsubscribe = observer.subscribe(() => {})
      await vi.waitFor(() => expect(calls).toBe(1))

      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
      await vi.waitFor(() => expect(calls).toBe(2))
      unsubscribe()
    } finally {
      queryClient.unmount()
    }
  })
})

describe('query retry policy (actual attempt counts)', () => {
  it.each([
    ['a network error', network],
    ['a timeout', timeout],
    ['HTTP 502', http(502)],
    ['HTTP 503', http(503)],
    ['HTTP 504', http(504)],
  ])('retries %s exactly once', async (_label, make) => {
    const { attempts, result } = await attemptsFor(make)
    expect(attempts).toBe(2)
    expect(result.status).toBe('error')
  })

  it.each([400, 401, 403, 404, 409, 422, 429, 500])(
    'does not retry HTTP %i',
    async (status) => {
      const { attempts, result } = await attemptsFor(http(status))
      expect(attempts).toBe(1)
      expect(normalizeApiError(result.error)).toMatchObject({
        kind: 'http',
        status,
      })
    },
  )

  it('does not retry unexpected (non-Axios) errors', async () => {
    const { attempts, result } = await attemptsFor(() => new TypeError('bug'))
    expect(attempts).toBe(1)
    expect(normalizeApiError(result.error).kind).toBe('unknown')
  })

  it('does not retry a canceled request', async () => {
    const { attempts, result } = await attemptsFor(() => new CanceledError())
    expect(attempts).toBe(1)
    expect(normalizeApiError(result.error).kind).toBe('canceled')
  })

  it('does not retry a configuration error, and sends nothing', async () => {
    vi.stubEnv('VITE_API_BASE_URL', undefined)
    vi.resetModules()
    const { apiClient: unconfigured } =
      await import('@/shared/lib/api/apiClient')
    const adapter = vi.fn()
    let attempts = 0
    const result = await settle({
      queryKey: nextKey('configuration'),
      queryFn: () => {
        attempts++
        return unconfigured.get('/things', { adapter })
      },
    })
    expect(attempts).toBe(1)
    expect(adapter).not.toHaveBeenCalled()
    expect(normalizeApiError(result.error).kind).toBe('configuration')
  })

  it('returns the data when the single retry succeeds', async () => {
    let calls = 0
    const adapter = async (config) => {
      if (++calls === 1) throw network(config)
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    const result = await settle({
      queryKey: nextKey('recover'),
      queryFn: request(adapter),
    })
    expect(calls).toBe(2)
    expect(result.status).toBe('success')
    expect(result.data.data).toEqual({ ok: true })
  })

  it('keeps the original Axios error in query state', async () => {
    const failure = http(404)({})
    const result = await settle({
      queryKey: nextKey('original-error'),
      queryFn: request(async () => {
        throw failure
      }),
    })
    expect(result.error).toBe(failure)
  })

  it('allows a query to override the retry rule', async () => {
    let attempts = 0
    await settle({
      queryKey: nextKey('retry-override'),
      retry: false,
      queryFn: (context) => {
        attempts++
        return request(failWith(network))(context)
      },
    })
    expect(attempts).toBe(1)
  })
})

describe('cancellation', () => {
  it('aborts the signal and the Axios request when the query is cancelled', async () => {
    let attempts = 0
    let axiosError
    const queryKey = nextKey('cancel')
    // Never resolves unless the signal aborts, like a slow real request.
    const adapter = (config) =>
      new Promise((_resolve, reject) => {
        config.signal.addEventListener('abort', () =>
          reject(new CanceledError()),
        )
      })

    const fetched = queryClient
      .fetchQuery({
        queryKey,
        queryFn: async (context) => {
          attempts++
          try {
            return await request(adapter)(context)
          } catch (error) {
            axiosError = error
            throw error
          }
        },
      })
      .catch((error) => error)

    await vi.waitFor(() => expect(attempts).toBe(1))
    await queryClient.cancelQueries({ queryKey })
    const outcome = await fetched

    expect(outcome).toBeInstanceOf(CancelledError)
    expect(normalizeApiError(axiosError).kind).toBe('canceled')
    expect(attempts).toBe(1)
  })
})

describe('mutation retry policy', () => {
  it.each([
    ['a network error', network],
    ['HTTP 503', http(503)],
    ['a timeout', timeout],
  ])('never retries a failed mutation (%s)', async (_label, make) => {
    const mutationFn = vi.fn(async () => {
      await apiClient.post(
        '/things',
        {},
        {
          baseURL: BASE_URL,
          adapter: failWith(make),
        },
      )
    })
    const observer = new MutationObserver(queryClient, { mutationFn })
    await observer.mutate().catch(() => {})
    expect(mutationFn).toHaveBeenCalledTimes(1)
    expect(observer.getCurrentResult().status).toBe('error')
  })
})
