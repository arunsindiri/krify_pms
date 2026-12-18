import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LoginCard from '@/modules/auth/components/LoginCard'
import { GIS_SCRIPT_URL } from '@/modules/auth/lib/googleIdentityService'
import { env } from '@/shared/config/env'

vi.mock('@/shared/config/env', () => ({
  env: { apiBaseUrl: '', googleClientId: '' },
}))

afterEach(() => {
  document
    .querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`)
    .forEach((script) => script.remove())
  env.googleClientId = ''
})

describe('LoginCard', () => {
  it('is a region named by its "Welcome back!" heading', () => {
    render(<LoginCard />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'Welcome back!' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Welcome back!' }),
    ).toBeInTheDocument()
  })

  it('shows the confirmed copy', () => {
    render(<LoginCard />)
    expect(screen.getByText('Krify PMS')).toBeInTheDocument()
    expect(screen.getByText('PROJECT MANAGEMENT SYSTEM')).toBeInTheDocument()
    expect(
      screen.getByText('Sign in to access your workspace.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Use your registered organization email to sign in.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Having trouble signing in?')).toBeInTheDocument()
    expect(screen.getByText('Contact your administrator')).toBeInTheDocument()
  })

  describe('while sign-in is not implemented', () => {
    it('shows the unavailable Google button and says so in text', () => {
      render(<LoginCard />)
      expect(
        screen.getByRole('button', {
          name: 'Continue with Google, not available yet',
        }),
      ).toBeDisabled()
      expect(
        screen.getByText('Google sign-in is not available yet.'),
      ).toBeInTheDocument()
    })

    it('shows the administrator contact as plain text, not a dead link', () => {
      render(<LoginCard />)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })
  })

  describe('with Google sign-in enabled', () => {
    it('drops the unavailable text and shows the loading state while the SDK loads', () => {
      env.googleClientId = 'test-client.apps.googleusercontent.com'
      render(<LoginCard onGoogleCredential={vi.fn()} />)
      expect(
        screen.getByRole('button', { name: 'Continue with Google, loading' }),
      ).toBeDisabled()
      expect(
        screen.queryByText('Google sign-in is not available yet.'),
      ).not.toBeInTheDocument()
    })

    it('passes the submitting state to the button', () => {
      env.googleClientId = 'test-client.apps.googleusercontent.com'
      render(<LoginCard onGoogleCredential={vi.fn()} isSigningIn />)
      expect(
        screen.getByRole('button', { name: 'Continue with Google' }),
      ).toHaveAttribute('aria-busy', 'true')
    })
  })

  describe('administrator contact', () => {
    it('is a real link when a verified destination is supplied', () => {
      render(<LoginCard adminContactHref="https://example.test/help" />)
      const link = screen.getByRole('link', {
        name: 'Contact your administrator',
      })
      expect(link).toHaveAttribute('href', 'https://example.test/help')
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    })
  })

  it('shows the Krify logo as a decorative image next to the brand text', () => {
    const { container } = render(<LoginCard />)
    const logo = container.querySelector('img')
    expect(logo).toHaveAttribute('alt', '')
    expect(logo.getAttribute('src')).toMatch(/svg/i)
    expect(container.querySelectorAll('hr')).toHaveLength(1)
  })

  describe('retry action', () => {
    it('is offered only with a message and a handler, and reports clicks', async () => {
      const onRetry = vi.fn()
      const { rerender } = render(<LoginCard errorMessage="Down." />)
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
      rerender(<LoginCard onRetry={onRetry} />)
      expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
      rerender(<LoginCard errorMessage="Down." onRetry={onRetry} />)
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('is disabled and relabelled while the retry runs', () => {
      render(<LoginCard errorMessage="Down." onRetry={() => {}} isRetrying />)
      expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled()
    })
  })
})
