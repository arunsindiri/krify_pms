import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ME_QUERY_KEY } from '@/modules/auth/api/authQueries'
import {
  ME,
  makeQueryClient,
  renderWithProviders,
} from '@/modules/auth/testUtils'
import RequireAdmin from './RequireAdmin'
import RoleHome from './RoleHome'

const adminMe = { ...ME, organisationRole: { id: 'r', name: 'Org Admin' } }
const memberMe = { ...ME, organisationRole: { id: 'r2', name: 'Member' } }

const clientWith = (me) => {
  const client = makeQueryClient()
  client.setQueryData(ME_QUERY_KEY, me)
  return client
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <RoleHome>
            <p>member home</p>
          </RoleHome>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <p>admin area</p>
          </RequireAdmin>
        }
      />
    </Routes>
  )
}

describe('RequireAdmin', () => {
  it('shows the admin area to an Org Admin', () => {
    renderWithProviders(<App />, {
      path: '/admin',
      client: clientWith(adminMe),
    })
    expect(screen.getByText('admin area')).toBeInTheDocument()
  })

  it.each([
    ['a member', memberMe],
    ['a user without a role', { ...ME, organisationRole: null }],
  ])('sends %s back to the home route', (_name, me) => {
    renderWithProviders(<App />, { path: '/admin', client: clientWith(me) })
    expect(screen.queryByText('admin area')).not.toBeInTheDocument()
    expect(screen.getByText('member home')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/)
  })

  it('renders nothing while the session is unknown', () => {
    const { container } = renderWithProviders(<App />, {
      path: '/admin',
      client: makeQueryClient(),
    })
    expect(container.querySelector('p:not([data-testid])')).toBeNull()
  })
})

describe('RoleHome', () => {
  it('keeps non-admins on the existing home and sends admins to the admin area', () => {
    const { unmount } = renderWithProviders(<App />, {
      path: '/',
      client: clientWith(memberMe),
    })
    expect(screen.getByText('member home')).toBeInTheDocument()
    unmount()
    renderWithProviders(<App />, { path: '/', client: clientWith(adminMe) })
    expect(screen.getByText('admin area')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/admin')
  })

  it('renders nothing while the session is unknown', () => {
    const { container } = renderWithProviders(<App />, {
      path: '/',
      client: makeQueryClient(),
    })
    expect(container.querySelector('p:not([data-testid])')).toBeNull()
  })
})
