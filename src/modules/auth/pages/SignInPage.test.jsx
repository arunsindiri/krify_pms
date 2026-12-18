import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GIS_SCRIPT_URL } from '@/modules/auth/lib/googleIdentityService'
import { apiClient } from '@/shared/lib/api/apiClient'
import { env } from '@/shared/config/env'
import {
  ME,
  httpError,
  makeQueryClient,
  renderWithProviders,
} from '@/modules/auth/testUtils'
import { ME_QUERY_KEY } from '@/modules/auth/api/authQueries'
import SignInPage from './SignInPage'

// A fixed, fake client ID and a fake Google SDK: no real credential is used.
vi.mock('@/shared/config/env', () => ({
  env: { apiBaseUrl: '/api', googleClientId: '' },
}))

const scripts = () =>
  document.querySelectorAll(`script[src="${GIS_SCRIPT_URL}"]`)
// The SDK loader initializes Google once per page, so the credential callback is
// captured from that one call and reused by every test.
let googleCallback
const api = {
  initialize: vi.fn((config) => {
    googleCallback = config.callback
  }),
  renderButton: vi.fn(),
  prompt: vi.fn(),
}

async function readyGoogle() {
  vi.stubGlobal('google', { accounts: { id: api } })
  // The SDK loader remembers a finished load, so a later test may not add a
  // script at all.
  await act(async () => {
    scripts()[0]?.dispatchEvent(new Event('load'))
  })
  return googleCallback
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<SignInPage />} />
      <Route path="/" element={<p>home</p>} />
      <Route path="/projects" element={<p>projects</p>} />
      <Route path="/admin" element={<p>admin dashboard</p>} />
      <Route path="/admin/members" element={<p>admin members</p>} />
    </Routes>
  )
}

const signInHint = () => screen.queryByRole('alert')

beforeEach(() => {
  env.googleClientId = 'test-client.apps.googleusercontent.com'
})
afterEach(() => {
  scripts().forEach((script) => script.remove())
  env.googleClientId = ''
  vi.restoreAllMocks()
})

function mount(extra = {}) {
  vi.spyOn(apiClient, 'get').mockRejectedValue(
    httpError(401, 'UNAUTHENTICATED'),
  )
  return renderWithProviders(<App />, { path: '/login', ...extra })
}

describe('SignInPage: landing by role', () => {
  const adminMe = { ...ME, organisationRole: { id: 'r', name: 'Org Admin' } }
  const memberMe = { ...ME, organisationRole: { id: 'r2', name: 'Member' } }
  const seeded = (me) => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, me)
    return client
  }

  it('sends an Org Admin to the admin dashboard after sign-in', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: adminMe } })
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => onCredential({ credential: 'c' }))
    expect(await screen.findByText('admin dashboard')).toBeInTheDocument()
  })

  it('keeps a non-admin on the existing home after sign-in', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { data: memberMe } })
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => onCredential({ credential: 'c' }))
    expect(await screen.findByText('home')).toBeInTheDocument()
  })

  it('honours a remembered admin destination for an admin, never for a non-admin', async () => {
    renderWithProviders(<App />, {
      path: '/login',
      state: { from: '/admin/members' },
      client: seeded(adminMe),
    })
    expect(await screen.findByText('admin members')).toBeInTheDocument()
  })

  it('does not send a non-admin to a remembered admin path', async () => {
    renderWithProviders(<App />, {
      path: '/login',
      state: { from: '/admin/members' },
      client: seeded(memberMe),
    })
    expect(await screen.findByText('home')).toBeInTheDocument()
  })
})

describe('SignInPage', () => {
  it('shows the existing login page with Google sign-in enabled', async () => {
    mount()
    expect(
      await screen.findByRole('heading', { name: 'Welcome back!' }),
    ).toBeInTheDocument()
    expect(scripts()).toHaveLength(1)
  })

  it('sends the Google credential to the backend and goes to the application only after it accepts it', async () => {
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: { data: ME } })
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => onCredential({ credential: 'google-credential' }))
    expect(post).toHaveBeenCalledWith('/v1/auth/pms-login', {
      idToken: 'google-credential',
    })
    expect(await screen.findByText('home')).toBeInTheDocument()
  })

  it('stays on the login page and explains a refusal, never entering the app', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      httpError(403, 'DOMAIN_NOT_ALLOWED'),
    )
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => onCredential({ credential: 'c' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only Krify Google Workspace accounts can sign in.',
    )
    expect(screen.queryByText('home')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('does not treat a credential alone as a session when the backend is unreachable', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      Object.assign(new Error('Network Error'), {
        isAxiosError: true,
        code: 'ERR_NETWORK',
      }),
    )
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => onCredential({ credential: 'c' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Cannot reach the server|Sign-in failed/,
    )
    expect(screen.queryByText('home')).not.toBeInTheDocument()
  })

  it('ignores a duplicate credential while signing in', async () => {
    let finish
    const post = vi.spyOn(apiClient, 'post').mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    mount()
    await screen.findByRole('heading', { name: 'Welcome back!' })
    const onCredential = await readyGoogle()
    await act(async () => {
      onCredential({ credential: 'one' })
      onCredential({ credential: 'two' })
    })
    expect(post).toHaveBeenCalledTimes(1)
    await act(async () => finish({ data: { data: ME } }))
  })

  it('sends a user who already has a session on to the requested page, only within the app', async () => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    renderWithProviders(<App />, {
      path: '/login',
      state: { from: '/projects?x=1' },
      client,
    })
    expect(await screen.findByText('projects')).toBeInTheDocument()
  })

  it.each([
    'https://evil.example/x',
    '//evil.example/x',
    'projects',
    undefined,
  ])('never follows an unsafe return address (%s)', async (from) => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, ME)
    renderWithProviders(<App />, { path: '/login', state: { from }, client })
    expect(await screen.findByText('home')).toBeInTheDocument()
  })

  it('tells the user when their session has expired and clears the flag from history state', async () => {
    mount({ state: { sessionExpired: true, from: '/projects' } })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your session has expired. Please sign in again.',
    )
    expect(signInHint()).toBeInTheDocument()
    expect(window.history.state?.usr?.sessionExpired).toBeUndefined()
  })
})

describe('SignInPage: the session check fails (server unavailable)', () => {
  const failing = (status = 503) =>
    vi.spyOn(apiClient, 'get').mockRejectedValue(httpError(status))

  it('stays usable: shows the login page, a friendly connection message and a retry', async () => {
    failing()
    renderWithProviders(<App />, { path: '/login' })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We cannot reach the server right now',
    )
    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
    // nothing was treated as a session
    expect(screen.queryByText('home')).not.toBeInTheDocument()
  })

  it('asks the server once, not again for each component that looks at the session', async () => {
    const get = failing()
    renderWithProviders(<App />, { path: '/login' })
    await screen.findByRole('alert')
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('retries on request and goes to the remembered page once the session is confirmed', async () => {
    const user = userEvent.setup()
    const get = failing()
    renderWithProviders(<App />, {
      path: '/login',
      state: { from: '/projects' },
    })
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(get).toHaveBeenCalledTimes(2)
    get.mockResolvedValue({ data: { data: ME } })
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('projects')).toBeInTheDocument()
  })

  it('does not show the connection message for a plain "not signed in"', async () => {
    mount()
    expect(
      await screen.findByRole('heading', { name: 'Welcome back!' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(screen.queryByText(/cannot reach the server/i)).toBeNull()
  })

  it('does not accept a Google credential as a session while the server is down', async () => {
    failing()
    renderWithProviders(<App />, { path: '/login' })
    await screen.findByRole('alert')
    const callback = await readyGoogle()
    await act(async () => callback({ credential: 'fake-credential' }))
    expect(screen.queryByText('home')).not.toBeInTheDocument()
  })
})
