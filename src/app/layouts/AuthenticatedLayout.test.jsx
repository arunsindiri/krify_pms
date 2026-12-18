import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AuthenticatedLayout from '@/app/layouts/AuthenticatedLayout'
import { ME_QUERY_KEY, RequireAdmin } from '@/modules/auth'
import {
  ME,
  httpError,
  makeQueryClient,
  renderWithProviders,
} from '@/modules/auth/testUtils'
import { apiClient } from '@/shared/lib/api/apiClient'

afterEach(() => vi.restoreAllMocks())

function App() {
  return (
    <Routes>
      <Route path="/login" element={<p>login page</p>} />
      <Route element={<AuthenticatedLayout />}>
        <Route path="/" element={<p>home content</p>} />
      </Route>
    </Routes>
  )
}

function signedIn() {
  const client = makeQueryClient()
  client.setQueryData(ME_QUERY_KEY, ME)
  return client
}

describe('AuthenticatedLayout: role and admin area', () => {
  const adminMe = { ...ME, organisationRole: { id: 'r', name: 'Org Admin' } }
  const memberMe = { ...ME, organisationRole: { id: 'r2', name: 'Member' } }
  const clientWith = (me) => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, me)
    return client
  }
  const AdminApp = () => (
    <Routes>
      <Route path="/" element={<p>member home</p>} />
      <Route element={<AuthenticatedLayout />}>
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <p>admin content</p>
            </RequireAdmin>
          }
        />
      </Route>
    </Routes>
  )

  it('shows the user name and the backend role in the header', () => {
    renderWithProviders(<AdminApp />, {
      path: '/admin',
      client: clientWith(adminMe),
    })
    expect(screen.getByText('admin content')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Account: Jane Doe, Org Admin' }),
    ).toBeInTheDocument()
  })

  it('keeps a signed-in non-admin out of the admin area', () => {
    renderWithProviders(<AdminApp />, {
      path: '/admin',
      client: clientWith(memberMe),
    })
    expect(screen.queryByText('admin content')).not.toBeInTheDocument()
    expect(screen.getByText('member home')).toBeInTheDocument()
  })
})

describe('AuthenticatedLayout', () => {
  it('shows the shell and the signed-in user in the header account button', () => {
    renderWithProviders(<App />, { client: signedIn() })
    expect(screen.getByText('home content')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Account: Jane Doe' }),
    ).toBeInTheDocument()
  })

  it('falls back to the email when there is no display name', () => {
    const client = makeQueryClient()
    client.setQueryData(ME_QUERY_KEY, {
      ...ME,
      user: { ...ME.user, displayName: '' },
    })
    renderWithProviders(<App />, { client })
    expect(
      screen.getByRole('button', { name: 'Account: jane@example.test' }),
    ).toBeInTheDocument()
  })

  it('signs out from the account dialog and returns to the login page', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 204 })
    renderWithProviders(<App />, { client: signedIn() })
    await userEvent.click(
      screen.getByRole('button', { name: 'Account: Jane Doe' }),
    )
    expect(screen.getByRole('dialog', { name: 'Account' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(post).toHaveBeenCalledWith('/v1/auth/sign-out')
    expect(await screen.findByText('login page')).toBeInTheDocument()
  })

  it('can be cancelled, and reports a failed sign-out without signing the user out', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(httpError(503))
    renderWithProviders(<App />, { client: signedIn() })
    await userEvent.click(
      screen.getByRole('button', { name: 'Account: Jane Doe' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(
      await screen.findByText(
        'Could not sign out. Check your connection and try again.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('home content')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
