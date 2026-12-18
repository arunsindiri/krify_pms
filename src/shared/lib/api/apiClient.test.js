import { AxiosError, isAxiosError, isCancel } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { normalizeApiError } from '@/shared/lib/api/apiError'

// These tests use controlled per-request adapters, so no network is involved.
// A request-level adapter replaces only the final transport step: request
// interceptors (the base URL guard) and config merging still run, which is the
// behaviour under test. They do not verify real network behaviour.

const BASE_URL = 'https://backend.test'

async function loadClient(baseUrl) {
  vi.stubEnv('VITE_API_BASE_URL', baseUrl)
  vi.resetModules()
  const { apiClient } = await import('@/shared/lib/api/apiClient')
  return apiClient
}

function okAdapter(data = { ok: true }) {
  return vi.fn(async (config) => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: { 'x-test': 'yes' },
    config,
  }))
}

describe('apiClient', () => {
  describe('initialization', () => {
    it('reads the base URL from the environment configuration', async () => {
      const client = await loadClient(BASE_URL)
      expect(client.defaults.baseURL).toBe(BASE_URL)
    })

    it('sends cookies only for a cross-origin (absolute) base URL, never for a relative one', async () => {
      expect((await loadClient(BASE_URL)).defaults.withCredentials).toBe(true)
      expect(
        (await loadClient('http://api.example.test/api')).defaults
          .withCredentials,
      ).toBe(true)
      expect((await loadClient('/api')).defaults.withCredentials).toBe(false)
      expect((await loadClient('')).defaults.withCredentials).toBe(false)
    })

    it('defaults to a 15000 ms timeout and sets no auth headers', async () => {
      const client = await loadClient(BASE_URL)
      expect(client.defaults.timeout).toBe(15000)
      expect(JSON.stringify(client.defaults.headers)).not.toMatch(
        /authorization|cookie|content-type/i,
      )
    })

    it('registers exactly one request interceptor and no response interceptor', async () => {
      const client = await loadClient(BASE_URL)
      const active = (manager) => manager.handlers.filter(Boolean).length
      expect(active(client.interceptors.request)).toBe(1)
      expect(active(client.interceptors.response)).toBe(0)
    })

    it('starts without a backend URL and sends nothing while importing', async () => {
      const send = vi.spyOn(XMLHttpRequest.prototype, 'send')
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
      const client = await loadClient(undefined)
      expect(client.defaults.baseURL).toBeUndefined()
      expect(send).not.toHaveBeenCalled()
      expect(fetchSpy).not.toHaveBeenCalled()
    })
  })

  describe('requests', () => {
    it('passes the base URL and default timeout to the transport', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      await client.get('/things', { adapter })
      const config = adapter.mock.calls[0][0]
      expect(config.baseURL).toBe(BASE_URL)
      expect(config.url).toBe('/things')
      expect(config.timeout).toBe(15000)
    })

    it('accepts a relative base URL such as /api (the development proxy path)', async () => {
      const client = await loadClient('/api')
      const adapter = okAdapter()
      const controller = new AbortController()
      await client.get('/projects', {
        adapter,
        params: { page: 2 },
        signal: controller.signal,
      })
      const config = adapter.mock.calls[0][0]
      expect(config.baseURL).toBe('/api')
      expect(client.getUri(config)).toBe('/api/projects?page=2')
      expect(config.timeout).toBe(15000)
      expect(config.signal).toBe(controller.signal)
    })

    it('supports a per-request timeout override', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      await client.get('/slow', { adapter, timeout: 60000 })
      expect(adapter.mock.calls[0][0].timeout).toBe(60000)
    })

    it('supports standard request configuration', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      await client.post(
        '/things',
        { name: 'a' },
        {
          adapter,
          params: { page: 2 },
          headers: { 'X-Custom': 'value' },
        },
      )
      const config = adapter.mock.calls[0][0]
      expect(config.method).toBe('post')
      expect(config.params).toEqual({ page: 2 })
      expect(config.headers.get('X-Custom')).toBe('value')
      expect(JSON.parse(config.data)).toEqual({ name: 'a' })
    })

    it('does not force a Content-Type, so FormData can set its own', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      await client.get('/things', { adapter })
      expect(adapter.mock.calls[0][0].headers.has('Content-Type')).toBe(false)
    })

    it('returns the full Axios response without unwrapping data', async () => {
      const client = await loadClient(BASE_URL)
      const response = await client.get('/things', {
        adapter: okAdapter({ items: [1, 2] }),
      })
      expect(response.status).toBe(200)
      expect(response.statusText).toBe('OK')
      expect(response.headers['x-test']).toBe('yes')
      expect(response.config.url).toBe('/things')
      expect(response.data).toEqual({ items: [1, 2] })
    })
  })

  describe('missing base URL protection', () => {
    it.each([
      ['unset', undefined],
      ['empty', ''],
      ['whitespace only', '   '],
    ])(
      'rejects before sending when the base URL is %s',
      async (_label, value) => {
        const client = await loadClient(value)
        const adapter = okAdapter()
        const error = await client.get('/things', { adapter }).catch((e) => e)
        expect(adapter).not.toHaveBeenCalled()
        expect(isAxiosError(error)).toBe(true)
        expect(error.code).toBe('ERR_API_BASE_URL_MISSING')
        expect(error.message).toMatch(/VITE_API_BASE_URL/)
        expect(normalizeApiError(error).kind).toBe('configuration')
      },
    )

    it('also refuses an absolute URL when no base URL is configured', async () => {
      const client = await loadClient(undefined)
      const adapter = okAdapter()
      await expect(
        client.get('https://elsewhere.test/x', { adapter }),
      ).rejects.toMatchObject({ code: 'ERR_API_BASE_URL_MISSING' })
      expect(adapter).not.toHaveBeenCalled()
    })

    it('honours an explicit per-request baseURL', async () => {
      const client = await loadClient(undefined)
      const adapter = okAdapter()
      await client.get('/x', { adapter, baseURL: BASE_URL })
      expect(adapter.mock.calls[0][0].baseURL).toBe(BASE_URL)
    })
  })

  describe('cancellation', () => {
    it('hands an AbortSignal to the transport', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      const controller = new AbortController()
      await client.get('/things', { adapter, signal: controller.signal })
      expect(adapter.mock.calls[0][0].signal).toBe(controller.signal)
    })

    it('rejects an already-aborted request as canceled without sending it', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = okAdapter()
      const error = await client
        .get('/things', { adapter, signal: AbortSignal.abort() })
        .catch((e) => e)
      expect(adapter).not.toHaveBeenCalled()
      expect(isCancel(error)).toBe(true)
      expect(normalizeApiError(error).kind).toBe('canceled')
    })
  })

  describe('error handling', () => {
    it('rejects with the original Axios error, unchanged', async () => {
      const client = await loadClient(BASE_URL)
      const failure = new AxiosError(
        'Request failed',
        'ERR_BAD_RESPONSE',
        {},
        null,
        {
          status: 500,
          data: { detail: 'x' },
          headers: {},
          config: {},
        },
      )
      const error = await client
        .get('/things', { adapter: vi.fn().mockRejectedValue(failure) })
        .catch((e) => e)
      expect(error).toBe(failure)
      expect(error.response.data).toEqual({ detail: 'x' })
    })

    it('does not retry a failed request at the transport level', async () => {
      const client = await loadClient(BASE_URL)
      const adapter = vi
        .fn()
        .mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
      await client.get('/things', { adapter }).catch(() => {})
      expect(adapter).toHaveBeenCalledTimes(1)
    })
  })
})
