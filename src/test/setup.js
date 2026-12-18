import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals are off, so Testing Library cannot register its automatic
// cleanup. Unmount anything a test rendered so DOM state never leaks.
// Mock, environment-variable, and global restoration is configured in
// vitest.config.js (restoreMocks, unstubEnvs, unstubGlobals).
afterEach(() => {
  cleanup()
})

// jsdom does not implement the modal methods of <dialog>. This minimal stand-in
// reproduces what the tests rely on: showModal() and close() toggle `open`, and
// close() fires `close` asynchronously, as browsers do. Real modal behavior
// (focus containment, Escape, focus restoration, inert page) is NOT simulated;
// it is verified in a real browser.
if (
  typeof HTMLDialogElement !== 'undefined' &&
  typeof HTMLDialogElement.prototype.showModal !== 'function'
) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    queueMicrotask(() => this.dispatchEvent(new Event('close')))
  }
}

// Unit tests must never reach a real server: jsdom's origin is
// http://localhost:3000, which is where a developer's backend may be listening,
// so an unmocked request would otherwise get a real answer (for example a 401
// that signs a seeded test user out). Requests that a test does not mock fail
// like a network error. Tests that need a response mock `apiClient` or set an
// adapter themselves.
if (typeof window !== 'undefined') {
  const { AxiosError } = await import('axios')
  const { apiClient } = await import('@/shared/lib/api/apiClient')
  apiClient.defaults.adapter = (config) =>
    Promise.reject(
      new AxiosError('Network Error', AxiosError.ERR_NETWORK, config),
    )
}
