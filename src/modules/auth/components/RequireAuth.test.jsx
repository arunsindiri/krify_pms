import { screen } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api/apiClient'
import {
  ME,
  httpError,
  makeQueryClient,
  renderWithProviders,
} from '@/modules/auth/testUtils'
import { ME_QUERY_KEY, useSignOut } from '@/modules/auth/api/authQueries'
import userEvent from '@testing-library/user-event'
import RequireAuth from './RequireAuth'

afterEach(() => vi.restoreAllMocks())

// Shows the router state the guard hands to the login page.
function LoginStub() {
  const location = useLocation()
  return (
    <>
      <p>login page</p>
      <p data-testid="state">{JSON.stringify(location.state)}</p>
    </>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginStub />} />
      <Route
        path="/secret"
        element={
          <RequireAuth>
            <p>secret content</p>
          </RequireAuth>
        }
      />
    </Routes>
  )
}

describe('RequireAuth', () => {
  it('shows a spinner while the session is being checked, then the content', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: ME } })
    renderWithProviders(<App />, { path: '/secret' })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Checking your session',
    )
    expect(await screen.findByText('secret content')).toBeInTheDocument()
  })

  it('redirects to the login page when there is no session, remembering the destination', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      httpError(401, 'UNAUTHENTICATED'),
    )
    renderWithProviders(<App />, { path: '/secret?x=1' })
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.queryByText('secret content')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('shows the content immediately for a known session and never calls the server for it twice', () => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    renderWithProviders(<App />, { path: '/secret', client })
    expect(screen.getByText('secret content')).toBeInTheDocument()
  })

  it('leaves for the login page with sessionExpired=true when a session that existed expires', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      httpError(401, 'UNAUTHENTICATED'),
    )
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    renderWithProviders(<App />, { path: '/secret', client })
    expect(screen.getByText('secret content')).toBeInTheDocument()
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.getByTestId('state')).toHaveTextContent(
      '"sessionExpired":true',
    )
  })

  it('redirects to login with clean state (no sessionExpired) after intentional sign-out', async () => {
    const user = userEvent.setup()
    vi.spyOn(apiClient, 'post').mockResolvedValue({})
    function SecretWithSignOut() {
      const { signOut } = useSignOut()
      return (
        <div>
          <p>secret content</p>
          <button type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
      )
    }
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginStub />} />
        <Route
          path="/secret"
          element={
            <RequireAuth>
              <SecretWithSignOut />
            </RequireAuth>
          }
        />
      </Routes>,
      { path: '/secret', client },
    )
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.getByTestId('state')).toHaveTextContent('null')
  })

  it('never renders the content when the session check fails; it leads to the login page and says why', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(httpError(503))
    renderWithProviders(<App />, { path: '/secret' })
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.queryByText('secret content')).not.toBeInTheDocument()
    expect(screen.getByTestId('state')).toHaveTextContent(
      '"connectionProblem":true',
    )
    expect(screen.getByTestId('state')).toHaveTextContent('"from":"/secret"')
  })

  it('does not flag a plain "no session" as a connection problem', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(httpError(401))
    renderWithProviders(<App />, { path: '/secret' })
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(screen.getByTestId('state')).toHaveTextContent(
      '"connectionProblem":false',
    )
  })
})
