// @vitest-environment node
import { AxiosError, CanceledError } from 'axios'
import { describe, expect, it } from 'vitest'
import {
  API_BASE_URL_MISSING_CODE,
  API_ERROR_KINDS,
  DEV_PROXY_ERROR_HEADER,
  getBackendErrorCode,
  normalizeApiError,
} from '@/shared/lib/api/apiError'

function httpError(status, data = {}) {
  const config = { url: '/x', headers: { Authorization: 'Bearer SECRET' } }
  return new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
    config,
    null,
    { status, data, headers: {}, config, statusText: '' },
  )
}

describe('normalizeApiError', () => {
  describe('classification', () => {
    it('classifies a response with an error status as http, keeping status and code', () => {
      expect(normalizeApiError(httpError(404))).toEqual({
        kind: API_ERROR_KINDS.HTTP,
        message: 'Request failed with status 404.',
        status: 404,
        code: 'ERR_BAD_REQUEST',
      })
    })

    it('classifies a request without a response as a network error', () => {
      const result = normalizeApiError(
        new AxiosError('Network Error', 'ERR_NETWORK'),
      )
      expect(result).toEqual({
        kind: API_ERROR_KINDS.NETWORK,
        message: 'A network error occurred.',
        code: 'ERR_NETWORK',
      })
      expect(result).not.toHaveProperty('status')
    })

    it.each([
      ['ETIMEDOUT', 'timeout'],
      ['ECONNABORTED', 'timeout of 15000ms exceeded'],
    ])('classifies %s as a timeout', (code, message) => {
      const result = normalizeApiError(new AxiosError(message, code))
      expect(result.kind).toBe(API_ERROR_KINDS.TIMEOUT)
      expect(result.code).toBe(code)
    })

    it('does not treat a bare ECONNABORTED abort as a timeout', () => {
      const result = normalizeApiError(
        new AxiosError('Request aborted', 'ECONNABORTED'),
      )
      expect(result.kind).toBe(API_ERROR_KINDS.NETWORK)
    })

    it('does not treat ECONNABORTED without a message as a timeout', () => {
      const result = normalizeApiError(
        new AxiosError(undefined, 'ECONNABORTED'),
      )
      expect(result.kind).toBe(API_ERROR_KINDS.NETWORK)
    })

    it('classifies a canceled request as canceled, distinct from failures', () => {
      const result = normalizeApiError(new CanceledError('canceled'))
      expect(result.kind).toBe(API_ERROR_KINDS.CANCELED)
      expect(result.code).toBe('ERR_CANCELED')
    })

    it.each([
      API_BASE_URL_MISSING_CODE,
      'ERR_BAD_OPTION',
      'ERR_BAD_OPTION_VALUE',
      'ERR_INVALID_URL',
    ])('classifies %s as a configuration error', (code) => {
      const result = normalizeApiError(new AxiosError('bad config', code))
      expect(result.kind).toBe(API_ERROR_KINDS.CONFIGURATION)
      expect(result.code).toBe(code)
    })

    it('classifies non-Axios errors as unknown and keeps their message', () => {
      expect(normalizeApiError(new TypeError('boom'))).toEqual({
        kind: API_ERROR_KINDS.UNKNOWN,
        message: 'boom',
      })
    })
  })

  describe('unknown and malformed values', () => {
    it.each([
      ['a string', 'oops'],
      ['null', null],
      ['undefined', undefined],
      ['a number', 42],
      ['a plain object', { message: 'plain' }],
      ['an Error with an empty message', new Error('')],
    ])('returns a safe unknown error for %s', (_label, value) => {
      const result = normalizeApiError(value)
      expect(result.kind).toBe(API_ERROR_KINDS.UNKNOWN)
      expect(result.message.length).toBeGreaterThan(0)
    })
  })

  describe('safety', () => {
    it('does not expose response payloads or request configuration', () => {
      const error = httpError(500, {
        stack: 'SECRET_STACK',
        token: 'SECRET_TOKEN',
      })
      const serialized = JSON.stringify(normalizeApiError(error))
      expect(serialized).not.toContain('SECRET_STACK')
      expect(serialized).not.toContain('SECRET_TOKEN')
      expect(serialized).not.toContain('Bearer')
      expect(serialized).not.toContain('/x')
    })

    it('does not mutate the original error', () => {
      const error = httpError(503, { a: 1 })
      const before = {
        message: error.message,
        code: error.code,
        status: error.response.status,
        data: JSON.stringify(error.response.data),
      }
      Object.freeze(error)
      Object.freeze(error.response)
      normalizeApiError(error)
      expect({
        message: error.message,
        code: error.code,
        status: error.response.status,
        data: JSON.stringify(error.response.data),
      }).toEqual(before)
    })

    it('returns a new object on every call', () => {
      const error = httpError(404)
      expect(normalizeApiError(error)).not.toBe(normalizeApiError(error))
    })
  })

  describe('development proxy errors', () => {
    function proxyError(status, headerValue) {
      const config = { url: '/api/x' }
      return new AxiosError(
        `Request failed with status code ${status}`,
        'ERR_BAD_RESPONSE',
        config,
        null,
        {
          status,
          data: {},
          headers: { [DEV_PROXY_ERROR_HEADER]: headerValue },
          config,
          statusText: '',
        },
      )
    }

    it.each(['DEV_PROXY_TARGET_MISSING', 'DEV_PROXY_TARGET_INVALID'])(
      'classifies a 503 with %s as a configuration error',
      (code) => {
        const result = normalizeApiError(proxyError(503, code))
        expect(result.kind).toBe(API_ERROR_KINDS.CONFIGURATION)
        expect(result.code).toBe(code)
        expect(result.message).toContain('API_PROXY_TARGET')
        expect(result).not.toHaveProperty('status')
      },
    )

    it('keeps an unreachable backend (502) an ordinary http error', () => {
      const result = normalizeApiError(
        proxyError(502, 'DEV_PROXY_UPSTREAM_UNREACHABLE'),
      )
      expect(result).toMatchObject({ kind: API_ERROR_KINDS.HTTP, status: 502 })
    })

    it.each([
      ['an unknown code', 503, 'SOMETHING_ELSE'],
      ['an inherited property name', 503, 'constructor'],
      [
        'a configuration code on another status',
        502,
        'DEV_PROXY_TARGET_MISSING',
      ],
      ['a non-string value', 503, ['DEV_PROXY_TARGET_MISSING']],
      ['no header', 503, undefined],
    ])(
      'does not treat %s as a proxy configuration error',
      (_, status, value) => {
        const result = normalizeApiError(proxyError(status, value))
        expect(result).toMatchObject({ kind: API_ERROR_KINDS.HTTP, status })
      },
    )

    it('leaves a backend 503 without the marker as an http error', () => {
      expect(normalizeApiError(httpError(503))).toMatchObject({
        kind: API_ERROR_KINDS.HTTP,
        status: 503,
      })
    })
  })
})

describe('getBackendErrorCode', () => {
  it('reads a plain code from { error: { code } } and nothing else', () => {
    expect(
      getBackendErrorCode(
        httpError(401, { error: { code: 'INVALID_ID_TOKEN', message: 'x' } }),
      ),
    ).toBe('INVALID_ID_TOKEN')
    expect(
      getBackendErrorCode(httpError(500, { error: { code: 'lower case' } })),
    ).toBeUndefined()
    expect(
      getBackendErrorCode(httpError(500, { error: { code: { x: 1 } } })),
    ).toBeUndefined()
    expect(getBackendErrorCode(httpError(500, undefined))).toBeUndefined()
    expect(getBackendErrorCode(new Error('x'))).toBeUndefined()
  })
})
