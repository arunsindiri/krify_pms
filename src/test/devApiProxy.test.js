// @vitest-environment node
//
// Tests the development API proxy (vite.api-proxy.js) against real local HTTP
// servers: a temporary "backend" and a Vite server in middleware mode with the
// plugin. All servers listen on random free ports on 127.0.0.1 and are closed
// after every test, including failed ones. Credentials in fixtures are
// synthetic. No endpoint exists in the application.
import { Buffer } from 'node:buffer'
import { createServer as createHttpServer } from 'node:http'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import process from 'node:process'
import { join } from 'node:path'
import axios from 'axios'
import { createServer as createViteServer } from 'vite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  API_PROXY_MATCH,
  DEV_PROXY_ERROR_HEADER,
  DEV_PROXY_ERRORS,
  apiProxyPlugin,
  parseApiProxyTarget,
} from '../../vite.api-proxy.js'
import {
  API_ERROR_KINDS,
  DEV_PROXY_ERROR_HEADER as CLIENT_DEV_PROXY_ERROR_HEADER,
  normalizeApiError,
} from '@/shared/lib/api/apiError'
import { queryClient } from '@/shared/lib/query/queryClient'

const INDEX_HTML = '<!doctype html><html><body>SPA-INDEX</body></html>'
const SYNTHETIC_TOKEN = 'Bearer synthetic-test-token'

let cleanups = []
let root

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'krify-proxy-test-'))
  await writeFile(join(root, 'index.html'), INDEX_HTML)
})

afterEach(async () => {
  // Reverse order, tolerant of failures, so no server outlives its test.
  for (const cleanup of cleanups.reverse()) {
    try {
      await cleanup()
    } catch {
      // keep closing the rest
    }
  }
  cleanups = []
  await rm(root, { recursive: true, force: true })
})

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      cleanups.push(
        () =>
          new Promise((done) => {
            server.closeAllConnections?.()
            server.close(() => done())
          }),
      )
      resolve(server.address().port)
    })
  })
}

// A temporary backend. `handler(req, res, body)` answers; `seen` records requests.
async function startBackend(handler) {
  const seen = []
  const server = createHttpServer((req, res) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8')
      seen.push({
        method: req.method,
        url: req.url,
        headers: req.headers,
        body,
      })
      handler(req, res, body)
    })
  })
  const port = await listen(server)
  return { origin: `http://127.0.0.1:${port}`, port, seen, server }
}

// The Vite dev server (middleware mode) with the plugin, behind a plain HTTP
// server so requests travel the same path as in development.
async function startApp(target) {
  const vite = await createViteServer({
    configFile: false,
    root,
    logLevel: 'silent',
    appType: 'spa',
    plugins: [apiProxyPlugin({ target })],
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  cleanups.push(() => vite.close())
  const server = createHttpServer(vite.middlewares)
  const port = await listen(server)
  return { origin: `http://127.0.0.1:${port}`, port }
}

const json = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers })
  res.end(JSON.stringify(body))
}

describe('parseApiProxyTarget', () => {
  it.each([
    ['http://localhost:8080', 'http://localhost:8080'],
    ['https://api.example.test', 'https://api.example.test'],
    ['  https://api.example.test/  ', 'https://api.example.test'],
    ['http://127.0.0.1:3000/', 'http://127.0.0.1:3000'],
  ])('accepts the origin %s', (value, target) => {
    expect(parseApiProxyTarget(value)).toEqual({ ok: true, target })
  })

  it.each([undefined, null, '', '   ', 42])(
    'reports %j as missing',
    (value) => {
      expect(parseApiProxyTarget(value)).toEqual({
        ok: false,
        code: DEV_PROXY_ERRORS.TARGET_MISSING,
      })
    },
  )

  it.each([
    'localhost:8080',
    'ftp://api.example.test',
    'ws://api.example.test',
    '//api.example.test',
    'not a url',
    'http://',
    'https://user:synthetic-pass@api.example.test',
    'https://user@api.example.test',
    'https://api.example.test/v1',
    'https://api.example.test/?a=1',
    'https://api.example.test?',
    'https://api.example.test#frag',
    'javascript:alert(1)',
  ])('rejects the invalid target %s', (value) => {
    expect(parseApiProxyTarget(value)).toEqual({
      ok: false,
      code: DEV_PROXY_ERRORS.TARGET_INVALID,
    })
  })

  it('never echoes the rejected value', () => {
    const result = parseApiProxyTarget('https://user:synthetic-pass@x.test')
    expect(JSON.stringify(result)).not.toContain('synthetic-pass')
  })
})

describe('route matching', () => {
  const matches = (url) => new RegExp(API_PROXY_MATCH).test(url)

  it('matches /api, its subpaths and its query only', () => {
    for (const url of [
      '/api',
      '/api/',
      '/api/projects',
      '/api/a/b?x=1',
      '/api?x=1',
    ]) {
      expect(matches(url)).toBe(true)
    }
    for (const url of [
      '/apiary',
      '/api2',
      '/apis/x',
      '/login',
      '/',
      '/x/api/y',
      '/API',
    ]) {
      expect(matches(url)).toBe(false)
    }
  })
})

describe('plugin activation', () => {
  const hook = (env) =>
    apiProxyPlugin({ target: 'http://localhost:9' }).config({}, env)

  it('configures the proxy only for a development server', () => {
    const config = hook({
      command: 'serve',
      mode: 'development',
      isPreview: false,
    })
    expect(Object.keys(config.server.proxy)).toEqual([API_PROXY_MATCH])
  })

  it('does nothing for production builds, preview or tests', () => {
    expect(
      hook({ command: 'build', mode: 'production', isPreview: false }),
    ).toBeUndefined()
    expect(
      hook({ command: 'serve', mode: 'development', isPreview: true }),
    ).toBeUndefined()
    expect(
      hook({ command: 'serve', mode: 'test', isPreview: false }),
    ).toBeUndefined()
  })

  it('does not configure a proxy for a missing or invalid target', () => {
    const env = { command: 'serve', mode: 'development', isPreview: false }
    expect(apiProxyPlugin({ target: '' }).config({}, env)).toBeUndefined()
    expect(apiProxyPlugin({ target: 'nope' }).config({}, env)).toBeUndefined()
  })

  it('keeps no rewrite, verifies TLS and does not proxy websockets', () => {
    const config = hook({
      command: 'serve',
      mode: 'development',
      isPreview: false,
    })
    const options = config.server.proxy[API_PROXY_MATCH]
    expect(options.rewrite).toBeUndefined()
    expect(options.secure).toBe(true)
    expect(options.ws).toBe(false)
    expect(options.changeOrigin).toBe(true)
  })

  it('uses the same marker header and codes as the client', () => {
    expect(DEV_PROXY_ERROR_HEADER).toBe(CLIENT_DEV_PROXY_ERROR_HEADER)
  })
})

describe('forwarding to a real backend', () => {
  it('forwards GET with the /api prefix, path and query intact', async () => {
    const backend = await startBackend((req, res) =>
      json(res, 200, { ok: true }),
    )
    const app = await startApp(backend.origin)

    const response = await fetch(`${app.origin}/api/items/7?x=1&y=a%20b&x=2`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(backend.seen).toHaveLength(1)
    expect(backend.seen[0].method).toBe('GET')
    expect(backend.seen[0].url).toBe('/api/items/7?x=1&y=a%20b&x=2')
  })

  it('forwards POST with a JSON body and returns the JSON response', async () => {
    const backend = await startBackend((req, res, body) =>
      json(res, 201, { received: JSON.parse(body) }),
    )
    const app = await startApp(backend.origin)

    const payload = { name: 'Synthetic', nested: { n: [1, 2, 3] } }
    const response = await fetch(`${app.origin}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ received: payload })
    expect(backend.seen[0].method).toBe('POST')
    expect(backend.seen[0].body).toBe(JSON.stringify(payload))
    expect(backend.seen[0].headers['content-type']).toBe('application/json')
  })

  it.each(['PUT', 'PATCH', 'DELETE'])('forwards %s', async (method) => {
    const backend = await startBackend((req, res) =>
      json(res, 200, { m: req.method }),
    )
    const app = await startApp(backend.origin)
    const response = await fetch(`${app.origin}/api/x`, { method })
    expect(await response.json()).toEqual({ m: method })
  })

  it('forwards request headers and sets the Host header to the backend', async () => {
    const backend = await startBackend((req, res) => json(res, 200, {}))
    const app = await startApp(backend.origin)

    await fetch(`${app.origin}/api/x`, {
      headers: {
        Authorization: SYNTHETIC_TOKEN,
        'X-Synthetic-Header': 'value-1',
        Accept: 'application/json',
      },
    })
    const { headers } = backend.seen[0]
    expect(headers.authorization).toBe(SYNTHETIC_TOKEN)
    expect(headers['x-synthetic-header']).toBe('value-1')
    expect(headers.accept).toBe('application/json')
    expect(headers.host).toBe(`127.0.0.1:${backend.port}`) // changeOrigin
    expect(headers.host).not.toBe(`127.0.0.1:${app.port}`)
  })

  it.each([
    [400, { error: 'bad' }],
    [401, { error: 'unauthorized' }],
    [404, { error: 'missing' }],
    [422, { errors: [{ field: 'name' }] }],
    [500, { error: 'boom' }],
    [503, { error: 'backend unavailable' }],
  ])('preserves a backend %i status and body', async (status, body) => {
    const backend = await startBackend((req, res) =>
      json(res, status, body, { 'X-Backend-Header': 'kept' }),
    )
    const app = await startApp(backend.origin)

    const response = await fetch(`${app.origin}/api/x`)
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual(body)
    expect(response.headers.get('x-backend-header')).toBe('kept')
  })

  it('does not let an upstream response imitate a proxy error marker', async () => {
    const backend = await startBackend((req, res) =>
      json(
        res,
        503,
        { error: 'upstream' },
        {
          [DEV_PROXY_ERROR_HEADER]: DEV_PROXY_ERRORS.TARGET_MISSING,
        },
      ),
    )
    const app = await startApp(backend.origin)

    const response = await fetch(`${app.origin}/api/x`)
    expect(response.status).toBe(503)
    expect(response.headers.get(DEV_PROXY_ERROR_HEADER)).toBeNull()

    const error = await axios
      .get(`${app.origin}/api/x`)
      .catch((caught) => caught)
    expect(normalizeApiError(error)).toMatchObject({
      kind: API_ERROR_KINDS.HTTP,
      status: 503,
    })
  })

  it('does not intercept frontend routes or look-alike prefixes', async () => {
    const backend = await startBackend((req, res) => json(res, 200, {}))
    const app = await startApp(backend.origin)

    for (const path of ['/', '/login', '/apiary', '/api2', '/apis/x']) {
      const response = await fetch(`${app.origin}${path}`, {
        headers: { Accept: 'text/html' },
      })
      expect(response.headers.get('content-type')).toContain('text/html')
      expect(await response.text()).toContain('SPA-INDEX')
    }
    expect(backend.seen).toHaveLength(0)
  })
})

describe('Axios through the proxy', () => {
  it('resolves a relative-style /api base URL and keeps the Axios contract', async () => {
    const backend = await startBackend((req, res) =>
      json(res, 200, { url: req.url }),
    )
    const app = await startApp(backend.origin)
    const client = axios.create({ baseURL: `${app.origin}/api`, timeout: 5000 })

    const response = await client.get('/projects', { params: { page: 2 } })
    expect(response.data).toEqual({ url: '/api/projects?page=2' })
    expect(response.status).toBe(200)
  })

  it('classifies a backend 404 as http with the original status', async () => {
    const backend = await startBackend((req, res) => json(res, 404, {}))
    const app = await startApp(backend.origin)
    const error = await axios.get(`${app.origin}/api/x`).catch((e) => e)
    expect(normalizeApiError(error)).toMatchObject({
      kind: 'http',
      status: 404,
    })
  })
})

describe('missing or invalid target', () => {
  const requests = ['/api', '/api/', '/api/projects', '/api?x=1']

  it.each([
    ['missing', undefined, DEV_PROXY_ERRORS.TARGET_MISSING],
    ['blank', '  ', DEV_PROXY_ERRORS.TARGET_MISSING],
    ['invalid', 'ftp://nope.test', DEV_PROXY_ERRORS.TARGET_INVALID],
    ['with credentials', 'https://u:p@x.test', DEV_PROXY_ERRORS.TARGET_INVALID],
  ])(
    'answers /api with a clear 503 JSON when the target is %s',
    async (_, target, code) => {
      const app = await startApp(target)
      for (const path of requests) {
        const response = await fetch(`${app.origin}${path}`, {
          headers: { Accept: 'text/html' }, // even a browser-like request
        })
        expect(response.status).toBe(503)
        expect(response.headers.get('content-type')).toContain(
          'application/json',
        )
        expect(response.headers.get(DEV_PROXY_ERROR_HEADER)).toBe(code)
        const body = await response.json()
        expect(body.code).toBe(code)
        expect(JSON.stringify(body)).not.toContain('SPA-INDEX')
        expect(JSON.stringify(body)).not.toContain('ftp://')
        expect(JSON.stringify(body)).not.toContain('u:p')
      }
    },
  )

  it('answers every method and HEAD without a body', async () => {
    const app = await startApp(undefined)
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const response = await fetch(`${app.origin}/api/x`, {
        method,
        body: '{}',
        headers: { 'Content-Type': 'application/json' },
      })
      expect(response.status).toBe(503)
    }
    const head = await fetch(`${app.origin}/api/x`, { method: 'HEAD' })
    expect(head.status).toBe(503)
    expect(await head.text()).toBe('')
  })

  it('still serves the app and look-alike routes', async () => {
    const app = await startApp(undefined)
    for (const path of ['/', '/login', '/apiary', '/api2']) {
      const response = await fetch(`${app.origin}${path}`, {
        headers: { Accept: 'text/html' },
      })
      expect(response.status).toBe(200)
      expect(await response.text()).toContain('SPA-INDEX')
    }
  })

  it('is classified as configuration and is not retried', async () => {
    for (const target of [undefined, 'ftp://nope.test']) {
      const app = await startApp(target)
      const error = await axios.get(`${app.origin}/api/x`).catch((e) => e)
      const normalized = normalizeApiError(error)
      expect(normalized.kind).toBe(API_ERROR_KINDS.CONFIGURATION)
      expect(queryClient.getDefaultOptions().queries.retry(0, error)).toBe(
        false,
      )
    }
  })
})

describe('unreachable backend', () => {
  async function unreachableApp() {
    const backend = await startBackend((req, res) => json(res, 200, {}))
    const app = await startApp(backend.origin)
    await new Promise((done) => {
      backend.server.closeAllConnections?.()
      backend.server.close(() => done())
    })
    return { app, backend }
  }

  it('answers 502 JSON without internal addresses', async () => {
    const { app, backend } = await unreachableApp()
    const response = await fetch(`${app.origin}/api/x?secret=synthetic`, {
      method: 'POST',
      headers: {
        Authorization: SYNTHETIC_TOKEN,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: 'synthetic-password' }),
    })
    expect(response.status).toBe(502)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(response.headers.get(DEV_PROXY_ERROR_HEADER)).toBe(
      DEV_PROXY_ERRORS.UPSTREAM_UNREACHABLE,
    )
    const text = await response.text()
    expect(JSON.parse(text).code).toBe(DEV_PROXY_ERRORS.UPSTREAM_UNREACHABLE)
    for (const leaked of [
      '127.0.0.1',
      String(backend.port),
      'ECONNREFUSED',
      'synthetic',
      SYNTHETIC_TOKEN,
    ]) {
      expect(text).not.toContain(leaked)
    }
  })

  it('is an http error and keeps the bounded query retry policy', async () => {
    const { app } = await unreachableApp()
    const error = await axios.get(`${app.origin}/api/x`).catch((e) => e)
    expect(normalizeApiError(error)).toMatchObject({
      kind: 'http',
      status: 502,
    })

    const retry = queryClient.getDefaultOptions().queries.retry
    expect(retry(0, error)).toBe(true) // one retry for a transient 502
    expect(retry(1, error)).toBe(false) // and no more
  })

  it('never retries mutations', () => {
    expect(queryClient.getDefaultOptions().mutations.retry).toBe(false)
  })

  it('survives repeated failures without unhandled errors', async () => {
    const { app } = await unreachableApp()
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    process.on('uncaughtException', unhandled)
    cleanups.push(() => {
      process.off('unhandledRejection', unhandled)
      process.off('uncaughtException', unhandled)
    })
    for (let i = 0; i < 3; i += 1) {
      const response = await fetch(`${app.origin}/api/x`)
      expect(response.status).toBe(502)
    }
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('does not write after headers were sent when the backend dies mid-response', async () => {
    const backend = await startBackend((req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/plain',
        'Content-Length': '100',
      })
      res.write('partial')
      setTimeout(() => res.destroy(), 20)
    })
    const app = await startApp(backend.origin)
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    process.on('uncaughtException', unhandled)
    cleanups.push(() => {
      process.off('unhandledRejection', unhandled)
      process.off('uncaughtException', unhandled)
    })

    const response = await fetch(`${app.origin}/api/x`)
    expect(response.status).toBe(200) // headers were already sent
    await expect(response.text()).rejects.toThrow() // the connection is ended
    expect(unhandled).not.toHaveBeenCalled()
  })
})
