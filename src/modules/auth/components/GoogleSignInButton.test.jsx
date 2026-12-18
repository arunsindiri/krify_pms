import { StrictMode } from 'react'
import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import GoogleSignInButton from '@/modules/auth/components/GoogleSignInButton'
import { GIS_SCRIPT_URL } from '@/modules/auth/lib/googleIdentityService'
import { env } from '@/shared/config/env'

// A fixed, fake client ID: no real credential is used in any test.
const FAKE_CLIENT_ID = 'test-client.apps.googleusercontent.com'
vi.mock('@/shared/config/env', () => ({
  env: { apiBaseUrl: '', googleClientId: '' },
}))

const scripts = () =>
  document.querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`)

function makeApi() {
  return {
    initialize: vi.fn(),
    renderButton: vi.fn((element) => {
      const frame = document.createElement('iframe')
      element.appendChild(frame)
    }),
    prompt: vi.fn(),
  }
}

// Provides the SDK, then reports the script as loaded.
async function finishLoading(api) {
  vi.stubGlobal('google', { accounts: { id: api } })
  await act(async () => {
    scripts()[0].dispatchEvent(new Event('load'))
  })
}

const callbackOf = (api) => api.initialize.mock.calls[0][0].callback

beforeEach(() => {
  env.googleClientId = FAKE_CLIENT_ID
})

afterEach(() => {
  scripts().forEach((script) => script.remove())
  env.googleClientId = ''
})

describe('GoogleSignInButton', () => {
  describe('when the page has not enabled Google sign-in', () => {
    it('is an honest unavailable control and loads nothing', () => {
      render(<GoogleSignInButton />)
      const button = screen.getByRole('button', {
        name: 'Continue with Google, not available yet',
      })
      expect(button).toBeDisabled()
      expect(button).toHaveTextContent('Continue with Google')
      expect(
        screen.getByText('Google sign-in is not available yet.'),
      ).toBeInTheDocument()
      expect(scripts()).toHaveLength(0)
    })

    it('ignores a loading flag and is skipped by the keyboard', () => {
      render(<GoogleSignInButton isLoading />)
      const button = screen.getByRole('button')
      expect(button).not.toHaveAttribute('aria-busy')
      button.focus()
      expect(button).not.toHaveFocus()
    })

    it('hides the Google mark from assistive technology', () => {
      render(<GoogleSignInButton />)
      const logo = screen.getByRole('button').querySelector('img')
      expect(logo).toHaveAttribute('alt', '')
      expect(logo.getAttribute('src')).toMatch(/svg/i)
    })
  })

  describe('without a configured client ID', () => {
    it('stays unavailable and does not load the SDK', () => {
      env.googleClientId = ''
      render(<GoogleSignInButton onCredential={vi.fn()} />)
      expect(
        screen.getByRole('button', {
          name: 'Continue with Google, not available yet',
        }),
      ).toBeDisabled()
      expect(scripts()).toHaveLength(0)
    })
  })

  describe('SDK loading', () => {
    it('shows a busy, disabled control while the SDK loads', () => {
      render(<GoogleSignInButton onCredential={vi.fn()} />)
      const button = screen.getByRole('button', {
        name: 'Continue with Google, loading',
      })
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(
        screen.queryByText('Google sign-in is not available yet.'),
      ).not.toBeInTheDocument()
      expect(scripts()).toHaveLength(1)
    })

    it("renders Google's own button once the SDK is ready", async () => {
      const api = makeApi()
      const { container } = render(
        <GoogleSignInButton onCredential={vi.fn()} />,
      )
      await finishLoading(api)

      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      const slot = container.querySelector('.login-google-official')
      expect(slot).toBeInTheDocument()
      expect(api.initialize).toHaveBeenCalledTimes(1)
      expect(api.initialize.mock.calls[0][0].client_id).toBe(FAKE_CLIENT_ID)
      expect(api.renderButton).toHaveBeenCalledTimes(1)
      expect(api.renderButton.mock.calls[0][0]).toBe(slot)
      expect(api.renderButton.mock.calls[0][1]).toMatchObject({
        type: 'standard',
        theme: 'outline',
        text: 'continue_with',
      })
      expect(api.prompt).not.toHaveBeenCalled()
    })

    it('reports a failed load honestly and stays disabled', async () => {
      render(<GoogleSignInButton onCredential={vi.fn()} />)
      await act(async () => {
        scripts()[0].dispatchEvent(new Event('error'))
      })
      expect(
        screen.getByRole('button', {
          name: 'Continue with Google, not available',
        }),
      ).toBeDisabled()
      expect(screen.getByRole('status')).toHaveTextContent(
        'Google sign-in could not be loaded. Reload the page to try again.',
      )
    })

    it('adds the script once for several buttons', () => {
      render(
        <>
          <GoogleSignInButton onCredential={vi.fn()} />
          <GoogleSignInButton onCredential={vi.fn()} />
        </>,
      )
      expect(scripts()).toHaveLength(1)
    })
  })

  describe('credentials', () => {
    it('passes only the ID token to the callback and keeps nothing', async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      render(<GoogleSignInButton onCredential={onCredential} />)
      await finishLoading(api)

      act(() => {
        callbackOf(api)({
          credential: 'fake.id.token',
          select_by: 'btn',
          clientId: FAKE_CLIENT_ID,
        })
      })
      expect(onCredential).toHaveBeenCalledTimes(1)
      expect(onCredential).toHaveBeenCalledWith('fake.id.token')
      expect(window.localStorage.length).toBe(0)
      expect(window.sessionStorage.length).toBe(0)
      expect(document.body.innerHTML).not.toContain('fake.id.token')
    })

    it('ignores responses without a credential', async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      render(<GoogleSignInButton onCredential={onCredential} />)
      await finishLoading(api)
      act(() => {
        callbackOf(api)({})
        callbackOf(api)({ credential: '' })
        callbackOf(api)(undefined)
      })
      expect(onCredential).not.toHaveBeenCalled()
    })

    it('ignores a duplicate credential until the submission has finished', async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      const { rerender } = render(
        <GoogleSignInButton onCredential={onCredential} />,
      )
      await finishLoading(api)

      act(() => {
        callbackOf(api)({ credential: 'first' })
        callbackOf(api)({ credential: 'first' })
      })
      expect(onCredential).toHaveBeenCalledTimes(1)

      rerender(<GoogleSignInButton onCredential={onCredential} isLoading />)
      act(() => callbackOf(api)({ credential: 'while-busy' }))
      expect(onCredential).toHaveBeenCalledTimes(1)

      rerender(
        <GoogleSignInButton onCredential={onCredential} isLoading={false} />,
      )
      act(() => callbackOf(api)({ credential: 'next-attempt' }))
      expect(onCredential).toHaveBeenCalledTimes(2)
      expect(onCredential).toHaveBeenLastCalledWith('next-attempt')
    })

    it("shows a busy, disabled control instead of Google's button while submitting", async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      const { container, rerender } = render(
        <GoogleSignInButton onCredential={onCredential} />,
      )
      await finishLoading(api)
      expect(container.querySelector('.login-google-official')).toBeTruthy()

      rerender(<GoogleSignInButton onCredential={onCredential} isLoading />)
      const button = screen.getByRole('button', {
        name: 'Continue with Google',
      })
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(container.querySelector('.login-google-official')).toBeNull()

      rerender(<GoogleSignInButton onCredential={onCredential} />)
      expect(container.querySelector('.login-google-official')).toBeTruthy()
      expect(api.renderButton).toHaveBeenCalledTimes(2)
    })
  })

  describe('lifecycle', () => {
    it('works under React StrictMode: one script, one initialization', async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      const { container } = render(
        <StrictMode>
          <GoogleSignInButton onCredential={onCredential} />
        </StrictMode>,
      )
      expect(scripts()).toHaveLength(1)
      await finishLoading(api)

      expect(api.initialize).toHaveBeenCalledTimes(1)
      expect(container.querySelectorAll('iframe')).toHaveLength(1)
      act(() => callbackOf(api)({ credential: 'strict-mode' }))
      expect(onCredential).toHaveBeenCalledTimes(1)
    })

    it('cleans up on unmount: late callbacks are ignored and the slot is emptied', async () => {
      const api = makeApi()
      const onCredential = vi.fn()
      const { container, unmount } = render(
        <GoogleSignInButton onCredential={onCredential} />,
      )
      await finishLoading(api)
      const slot = container.querySelector('.login-google-official')
      expect(slot.children.length).toBe(1)

      unmount()
      expect(slot.children.length).toBe(0)
      act(() => callbackOf(api)({ credential: 'after-unmount' }))
      expect(onCredential).not.toHaveBeenCalled()
    })

    it('does not update state after unmounting while the SDK is loading', async () => {
      const api = makeApi()
      const { unmount } = render(<GoogleSignInButton onCredential={vi.fn()} />)
      unmount()
      await finishLoading(api)
      expect(api.initialize).not.toHaveBeenCalled()
    })

    it('does not update state after unmounting while the SDK fails to load', async () => {
      const { unmount } = render(<GoogleSignInButton onCredential={vi.fn()} />)
      const script = scripts()[0]
      unmount()
      await act(async () => {
        script.dispatchEvent(new Event('error'))
      })
      expect(scripts()).toHaveLength(0)
    })

    it('uses the latest callback without re-initializing', async () => {
      const api = makeApi()
      const first = vi.fn()
      const second = vi.fn()
      const { rerender } = render(<GoogleSignInButton onCredential={first} />)
      await finishLoading(api)
      rerender(<GoogleSignInButton onCredential={second} />)
      act(() => callbackOf(api)({ credential: 'latest' }))
      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledWith('latest')
      expect(api.initialize).toHaveBeenCalledTimes(1)
    })
  })
})
