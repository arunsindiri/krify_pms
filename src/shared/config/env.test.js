// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'

// env.js reads import.meta.env once at module load, so each case stubs the
// variable and imports a fresh copy of the module.
async function loadEnv(value, googleClientId) {
  vi.stubEnv('VITE_API_BASE_URL', value)
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', googleClientId)
  vi.resetModules()
  const { env } = await import('@/shared/config/env')
  return env
}

describe('env', () => {
  it('exposes the configured API base URL', async () => {
    const env = await loadEnv('https://backend.test/api')
    expect(env.apiBaseUrl).toBe('https://backend.test/api')
  })

  it('trims surrounding whitespace from the configured URL', async () => {
    const env = await loadEnv('  https://backend.test  ')
    expect(env.apiBaseUrl).toBe('https://backend.test')
  })

  it('treats a blank value as not configured', async () => {
    expect((await loadEnv('')).apiBaseUrl).toBe('')
    expect((await loadEnv('   ')).apiBaseUrl).toBe('')
  })

  it('treats a missing variable as not configured without throwing', async () => {
    const env = await loadEnv(undefined)
    expect(env.apiBaseUrl).toBe('')
  })

  it('never invents a default backend URL', async () => {
    const env = await loadEnv(undefined)
    expect(env.apiBaseUrl).not.toMatch(/^https?:/)
  })

  describe('Google client ID', () => {
    it('exposes the configured, trimmed client ID', async () => {
      const env = await loadEnv('', '  id.apps.googleusercontent.com  ')
      expect(env.googleClientId).toBe('id.apps.googleusercontent.com')
    })

    it('treats a missing or blank client ID as not configured without throwing', async () => {
      expect((await loadEnv('', undefined)).googleClientId).toBe('')
      expect((await loadEnv('', '')).googleClientId).toBe('')
      expect((await loadEnv('', '   ')).googleClientId).toBe('')
    })

    it('never invents a default client ID', async () => {
      expect((await loadEnv(undefined, undefined)).googleClientId).toBe('')
    })
  })

  describe('automation API URL', () => {
    const load = async (value) => {
      vi.stubEnv('VITE_AUTOMATION_API_URL', value)
      vi.resetModules()
      return (await import('@/shared/config/env')).env.automationApiUrl
    }

    it('is the configured URL, trimmed, without a trailing slash', async () => {
      expect(await load(' http://localhost:4100/ ')).toBe(
        'http://localhost:4100',
      )
    })

    it('is empty when missing or blank: workflows use the sample store', async () => {
      expect(await load(undefined)).toBe('')
      expect(await load('  ')).toBe('')
    })
  })
})
