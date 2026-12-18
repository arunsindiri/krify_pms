import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GIS_LOAD_TIMEOUT_MS,
  GIS_SCRIPT_URL,
  connectGoogleIdentity,
  loadGoogleIdentityServices,
  readCredential,
  renderGoogleButton,
} from '@/modules/auth/lib/googleIdentityService'

const scripts = () =>
  document.querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`)

function makeApi() {
  return {
    initialize: vi.fn(),
    renderButton: vi.fn(),
    prompt: vi.fn(),
  }
}

afterEach(() => {
  // Drop any script a test left behind, and any load still waiting on it.
  scripts().forEach((script) => script.remove())
  vi.useRealTimers()
})

describe('loadGoogleIdentityServices', () => {
  it('adds the official script once and resolves when it provides the API', async () => {
    const promise = loadGoogleIdentityServices()
    expect(scripts()).toHaveLength(1)
    const script = scripts()[0]
    expect(script.async).toBe(true)
    expect(script.defer).toBe(true)

    const api = makeApi()
    vi.stubGlobal('google', { accounts: { id: api } })
    script.dispatchEvent(new Event('load'))
    await expect(promise).resolves.toBe(api)
  })

  it('shares one script and one promise between concurrent calls', () => {
    const first = loadGoogleIdentityServices()
    const second = loadGoogleIdentityServices()
    expect(second).toBe(first)
    expect(scripts()).toHaveLength(1)
  })

  it('does not add a script when the SDK is already present', async () => {
    const api = makeApi()
    vi.stubGlobal('google', { accounts: { id: api } })
    await expect(loadGoogleIdentityServices()).resolves.toBe(api)
    expect(scripts()).toHaveLength(0)
  })

  it('adopts a script tag that is already in the page', async () => {
    const existing = document.createElement('script')
    existing.src = GIS_SCRIPT_URL
    document.head.appendChild(existing)

    const promise = loadGoogleIdentityServices()
    expect(scripts()).toHaveLength(1)
    const api = makeApi()
    vi.stubGlobal('google', { accounts: { id: api } })
    existing.dispatchEvent(new Event('load'))
    await expect(promise).resolves.toBe(api)
  })

  it('rejects when the script fails to load, removes it and allows a retry', async () => {
    const promise = loadGoogleIdentityServices()
    scripts()[0].dispatchEvent(new Event('error'))
    await expect(promise).rejects.toThrow('failed to load')
    expect(scripts()).toHaveLength(0)

    loadGoogleIdentityServices()
    expect(scripts()).toHaveLength(1)
  })

  it('rejects when the script loads without providing the API', async () => {
    const promise = loadGoogleIdentityServices()
    scripts()[0].dispatchEvent(new Event('load'))
    await expect(promise).rejects.toThrow('without its API')
    expect(scripts()).toHaveLength(0)
  })

  it('rejects after a timeout when the script never answers', async () => {
    vi.useFakeTimers()
    const promise = loadGoogleIdentityServices()
    const rejection = expect(promise).rejects.toThrow('timed out')
    await vi.advanceTimersByTimeAsync(GIS_LOAD_TIMEOUT_MS)
    await rejection
    expect(scripts()).toHaveLength(0)
  })

  it('keeps a newer pending load when an older, removed script reports late', async () => {
    const first = loadGoogleIdentityServices()
    const staleScript = scripts()[0]
    staleScript.remove()
    const second = loadGoogleIdentityServices()
    const firstRejection = expect(first).rejects.toThrow('failed to load')
    staleScript.dispatchEvent(new Event('error'))
    await firstRejection
    expect(loadGoogleIdentityServices()).toBe(second)
  })

  it('starts a new load when the pending script was removed from the page', () => {
    const first = loadGoogleIdentityServices()
    scripts()[0].remove()
    const second = loadGoogleIdentityServices()
    expect(second).not.toBe(first)
    expect(scripts()).toHaveLength(1)
  })
})

describe('connectGoogleIdentity', () => {
  it('initializes once per SDK and client ID, without automatic sign-in or One Tap', () => {
    const api = makeApi()
    connectGoogleIdentity(api, 'client-a', vi.fn())
    connectGoogleIdentity(api, 'client-a', vi.fn())
    expect(api.initialize).toHaveBeenCalledTimes(1)
    expect(api.initialize).toHaveBeenCalledWith({
      client_id: 'client-a',
      callback: expect.any(Function),
      auto_select: false,
    })
    expect(api.prompt).not.toHaveBeenCalled()

    connectGoogleIdentity(api, 'client-b', vi.fn())
    expect(api.initialize).toHaveBeenCalledTimes(2)
  })

  it('delivers responses to the current receiver only, until it is released', () => {
    const api = makeApi()
    const first = vi.fn()
    const second = vi.fn()
    const releaseFirst = connectGoogleIdentity(api, 'client-c', first)
    const callback = api.initialize.mock.calls[0][0].callback

    callback({ credential: 'one' })
    expect(first).toHaveBeenCalledWith({ credential: 'one' })

    const releaseSecond = connectGoogleIdentity(api, 'client-c', second)
    releaseFirst() // a stale release must not detach the newer receiver
    callback({ credential: 'two' })
    expect(second).toHaveBeenCalledWith({ credential: 'two' })

    releaseSecond()
    callback({ credential: 'late' })
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
})

describe('readCredential', () => {
  it('returns only a non-empty string credential', () => {
    expect(readCredential({ credential: 'token' })).toBe('token')
    expect(readCredential({ credential: '' })).toBeNull()
    expect(readCredential({ credential: 42 })).toBeNull()
    expect(readCredential({})).toBeNull()
    expect(readCredential(undefined)).toBeNull()
  })
})

describe('renderGoogleButton', () => {
  it('renders the official button with supported options', () => {
    const api = makeApi()
    const element = document.createElement('div')
    renderGoogleButton(api, element, 350)
    expect(api.renderButton).toHaveBeenCalledWith(element, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'center',
      width: 350,
    })
  })

  it("keeps the width inside Google's 200 to 400 px range", () => {
    const api = makeApi()
    const element = document.createElement('div')
    renderGoogleButton(api, element, 900)
    renderGoogleButton(api, element, 50)
    renderGoogleButton(api, element, 0) // not measured (for example no layout)
    const widths = api.renderButton.mock.calls.map(([, o]) => o.width)
    expect(widths).toEqual([400, 200, 400])
  })
})
