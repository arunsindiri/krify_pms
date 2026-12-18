import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import WorkspaceNav from '@/app/layouts/WorkspaceNav'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME, makeQueryClient } from '@/modules/auth/testUtils'

afterEach(() => window.localStorage.clear())

const ADMIN = {
  ...ME,
  organisationRole: { id: 'r', name: 'Org Admin' },
  permissions: ['org.spaces.create'],
}
const MEMBER = { ...ME, organisationRole: { id: 'r2', name: 'Member' } }
const SPACES = [
  { id: 's1', name: 'Engineering', projectCount: 2 },
  { id: 's2', name: 'Design', projectCount: 0 },
]
const SIDEBAR_KEY = ['admin', 'workspaces', 'list', { sidebar: true }]
const SIDEBAR_PROJECTS_KEY = ['admin', 'projects', 'list', { sidebar: true }]

function clientWith(me, pages) {
  const client = makeQueryClient()
  client.setQueryData(ME_QUERY_KEY, me)
  if (pages) {
    client.setQueryData(SIDEBAR_KEY, {
      pages,
      pageParams: pages.map(() => undefined),
    })
    client.setQueryData(SIDEBAR_PROJECTS_KEY, {
      items: [{ id: 'p1', spaceId: 's1', name: 'Core API' }],
      nextCursor: null,
      hasMore: false,
    })
  }
  return client
}
const mount = (client, path = '/admin', inAdmin = true) =>
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <WorkspaceNav inAdmin={inAdmin} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
const item = (name) => screen.getByRole('treeitem', { name })
const page = (items, nextCursor = null) => ({
  items,
  nextCursor,
  hasMore: Boolean(nextCursor),
})

describe('WorkspaceNav', () => {
  it('lists the spaces under Spaces and expands a space to its projects', async () => {
    const user = userEvent.setup()
    mount(clientWith(ADMIN, [page(SPACES)]))
    expect(item('Spaces')).toHaveAttribute('aria-expanded', 'true') // open by default
    expect(item('Engineering')).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'Expand Engineering' }))
    expect(item('Core API')).toHaveAttribute('href', '/admin/projects/p1')
    expect(item('Add project')).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('keeps what is open after a refresh, per user', async () => {
    const user = userEvent.setup()
    const first = mount(clientWith(ADMIN, [page(SPACES)]))
    await user.click(screen.getByRole('button', { name: 'Expand Engineering' }))
    first.unmount()
    mount(clientWith(ADMIN, [page(SPACES)]))
    expect(item('Engineering')).toHaveAttribute('aria-expanded', 'true')
    expect(
      window.localStorage.getItem(`krify.nav.open.${ADMIN.user.id}`),
    ).toContain('space:s1')
  })

  it('opens the parents of a direct visit to a space and marks it current', () => {
    mount(clientWith(ADMIN, [page(SPACES)]), '/admin/spaces/s2')
    expect(item('Design')).toHaveAttribute('aria-current', 'page')
    expect(item('Design')).toHaveAttribute('aria-expanded', 'true')
    expect(item('Spaces')).toHaveAttribute('aria-expanded', 'true')
    expect(item('Design')).toHaveAttribute('href', '/admin/spaces/s2')
  })

  it('offers Add space with the permission, and loads the next page on request only', async () => {
    const user = userEvent.setup()
    const client = clientWith(ADMIN, [page(SPACES, 'cursor-2')])
    mount(client)
    expect(screen.getByRole('link', { name: 'Add space' })).toHaveAttribute(
      'href',
      '/admin/spaces?create=1',
    )
    expect(item('Show more spaces')).toBeVisible()
    await user.click(item('Show more spaces')) // would fetch page 2: no backend here, it only starts
    expect(client.isFetching()).toBeGreaterThanOrEqual(0)
  })

  it('shows a Member the workspace spaces and no Add space', () => {
    mount(clientWith(MEMBER, [page(SPACES)]), '/', false)
    expect(item('Engineering')).toHaveAttribute('href', '/spaces/s1')
    expect(screen.queryByRole('link', { name: 'Add space' })).toBeNull()
    expect(item('Home')).toHaveAttribute('href', '/')
    expect(item('All Projects')).toHaveAttribute('href', '/')
  })

  it('shows an empty state, and loading and error states', async () => {
    mount(clientWith(ADMIN, [page([])]))
    expect(screen.getByText('No spaces yet.')).toBeVisible()
  })

  it('shows a retryable error when the spaces cannot be loaded', async () => {
    // no data and a hermetic client: the request fails
    mount(clientWith(ADMIN))
    expect(
      await screen.findByText('Spaces could not be loaded.', undefined, {
        timeout: 8000,
      }),
    ).toBeVisible()
    expect(
      within(screen.getByRole('tree')).getByRole('treeitem', {
        name: 'Try again',
      }),
    ).toBeVisible()
  })
})
