import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GIS_SCRIPT_URL } from '@/modules/auth/lib/googleIdentityService'
import LoginPage from '@/modules/auth/pages/LoginPage'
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

describe('LoginPage', () => {
  it('is one main landmark with the product headline as its h1', () => {
    render(<LoginPage />)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Manage Projects. Drive Delivery.')
    expect(within(headings[0]).getByText('Delivery.')).toBeInTheDocument()
  })

  it('shows the product description', () => {
    render(<LoginPage />)
    expect(
      screen.getByText(
        'Plan, track, and deliver projects with your team in one connected workspace.',
      ),
    ).toBeInTheDocument()
  })

  it('lists the three feature highlights with decorative icons', () => {
    render(<LoginPage />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('PlanSet goals & milestones')
    expect(items[1]).toHaveTextContent('CollaborateWork better as a team')
    expect(items[2]).toHaveTextContent('DeliverTrack progress & results')
    for (const item of items) {
      expect(item.querySelector('img')).toHaveAttribute('alt', '')
    }
  })

  it('has a logical heading hierarchy: h1 then the h2 of the sign-in card', () => {
    render(<LoginPage />)
    const levels = screen
      .getAllByRole('heading')
      .map((heading) => heading.tagName)
    expect(levels).toEqual(['H1', 'H2'])
  })

  it('stands alone: no application shell landmarks and no invented functionality', () => {
    render(<LoginPage />)
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByText(/inbox/i)).not.toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('renders the Google button as unavailable by default', () => {
    render(<LoginPage />)
    expect(
      screen.getByRole('button', {
        name: 'Continue with Google, not available yet',
      }),
    ).toBeDisabled()
  })

  it('does not load the Google SDK unless Google sign-in is enabled', () => {
    env.googleClientId = 'test-client.apps.googleusercontent.com'
    render(<LoginPage />)
    expect(
      document.querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`),
    ).toHaveLength(0)
  })

  it('passes the credential handler, busy state and admin link down', () => {
    env.googleClientId = 'test-client.apps.googleusercontent.com'
    render(
      <LoginPage
        onGoogleCredential={vi.fn()}
        adminContactHref="https://example.test/help"
      />,
    )
    expect(
      document.querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`),
    ).toHaveLength(1)
    expect(
      screen.getByRole('link', { name: 'Contact your administrator' }),
    ).toHaveAttribute('href', 'https://example.test/help')
  })

  it('shows the submitting state while signing in', () => {
    env.googleClientId = 'test-client.apps.googleusercontent.com'
    render(<LoginPage onGoogleCredential={vi.fn()} isSigningIn />)
    expect(
      screen.getByRole('button', { name: 'Continue with Google' }),
    ).toHaveAttribute('aria-busy', 'true')
  })
})
