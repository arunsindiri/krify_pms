import { useQueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { Link, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import AppProviders from '@/app/providers/AppProviders'
import { queryClient } from '@/shared/lib/query/queryClient'
import { store } from '@/app/store/store'

vi.mock('@tanstack/react-query-devtools', () => ({
  ReactQueryDevtools: ({ initialIsOpen }) => (
    <div
      data-testid="devtools-stub"
      data-initially-open={String(initialIsOpen)}
    />
  ),
}))

// Small test-only consumer: reads every context AppProviders is meant to supply.
function Consumer() {
  const reduxStore = useStore()
  const client = useQueryClient()
  const location = useLocation()
  const state = useSelector((current) => current)
  const dispatch = useDispatch()
  return (
    <section>
      <p data-testid="same-store">{String(reduxStore === store)}</p>
      <p data-testid="same-client">{String(client === queryClient)}</p>
      <p data-testid="path">{location.pathname}</p>
      <p data-testid="state">{JSON.stringify(state)}</p>
      <button type="button" onClick={() => dispatch({ type: 'test/ping' })}>
        Dispatch
      </button>
      <Link to="/next">Go next</Link>
    </section>
  )
}

describe('AppProviders', () => {
  it('renders its children', () => {
    render(
      <AppProviders>
        <p>Child content</p>
      </AppProviders>,
    )
    expect(screen.getByText('Child content')).toBeInTheDocument()
  })

  it('provides Redux, QueryClient, and Router context to descendants', async () => {
    const user = userEvent.setup()
    render(
      <AppProviders>
        <Consumer />
      </AppProviders>,
    )
    expect(screen.getByTestId('state')).toHaveTextContent('{}')
    expect(screen.getByTestId('path')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dispatch' }))
    expect(screen.getByTestId('state')).toHaveTextContent('{}')
  })

  it('reuses the existing store and QueryClient singletons', () => {
    render(
      <AppProviders>
        <Consumer />
      </AppProviders>,
    )
    expect(screen.getByTestId('same-store')).toHaveTextContent('true')
    expect(screen.getByTestId('same-client')).toHaveTextContent('true')
  })

  it('provides a working router for navigation', async () => {
    const user = userEvent.setup()
    window.history.pushState({}, '', '/')
    render(
      <AppProviders>
        <Consumer />
        <Routes>
          <Route path="/next" element={<p>Next page</p>} />
        </Routes>
      </AppProviders>,
    )
    expect(screen.getByTestId('path')).toHaveTextContent('/')
    await user.click(screen.getByRole('link', { name: 'Go next' }))
    expect(screen.getByTestId('path')).toHaveTextContent('/next')
    expect(screen.getByText('Next page')).toBeInTheDocument()
    window.history.pushState({}, '', '/')
  })

  it('mounts exactly one router (a nested router would throw)', () => {
    // React Router refuses to render a Router inside another Router, so an
    // extra router mounted by AppProviders would have crashed these renders.
    expect(() =>
      render(
        <AppProviders>
          <Consumer />
        </AppProviders>,
      ),
    ).not.toThrow()
  })

  // The DevTools package renders nothing unless NODE_ENV is "development",
  // and Vitest runs with NODE_ENV "test", so the package itself cannot be
  // observed here. Only its module is replaced with a stub (no provider is
  // mocked) to test AppProviders' own development-only gating. The real
  // DevTools are verified in a browser and in a production build.
  describe('Query DevTools gating', () => {
    it('is not rendered when not in development', () => {
      vi.stubEnv('DEV', false)
      render(
        <AppProviders>
          <p>App</p>
        </AppProviders>,
      )
      expect(screen.queryByTestId('devtools-stub')).not.toBeInTheDocument()
    })

    it('is rendered, closed, when in development', () => {
      vi.stubEnv('DEV', true)
      render(
        <AppProviders>
          <p>App</p>
        </AppProviders>,
      )
      expect(screen.getByTestId('devtools-stub')).toHaveAttribute(
        'data-initially-open',
        'false',
      )
    })
  })
})
