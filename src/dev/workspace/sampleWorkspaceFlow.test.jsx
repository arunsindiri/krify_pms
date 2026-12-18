import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import AppRoutes from '@/app/routes/AppRoutes'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME, makeQueryClient } from '@/modules/auth/testUtils'
import MockWorkspaceSource from '@/dev/workspace/MockWorkspaceSource'

// The real authenticated routes on the development sample source: Home, the
// sidebar's Spaces and Projects, and the Project List, reached by clicking.
function renderApp(path, { signedIn = true } = {}) {
  const client = makeQueryClient()
  client.setQueryData(ME_QUERY_KEY, signedIn ? ME : null)
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <MockWorkspaceSource>
          <AppRoutes />
        </MockWorkspaceSource>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
const LAZY = { timeout: 15000 }

describe('sample workspace on the real routes', () => {
  it('goes from Home through a space and a project to the Project List', async () => {
    const user = userEvent.setup()
    renderApp('/')
    expect(
      await screen.findByRole('heading', { name: /^Good .*, Jane!/ }, LAZY),
    ).toBeVisible()
    // Overview only
    expect(screen.queryByRole('tab', { name: 'Board' })).toBeNull()

    const nav = screen.getByRole('navigation', { name: 'Secondary' })
    await user.click(within(nav).getByRole('button', { name: 'Expand BU-1' }))
    await user.click(within(nav).getByRole('treeitem', { name: 'Subzillo' }))

    // the Project List, with its project-level tabs and the TaskGrid
    expect(
      await screen.findByRole('tab', { name: 'Board' }, LAZY),
    ).toBeVisible()
    expect(
      screen.getByRole('tab', { name: 'List', selected: true }),
    ).toBeVisible()
    expect(
      await screen.findByText('Logo Design', undefined, LAZY),
    ).toBeVisible()
    // the project is current in the sidebar, with its space open
    expect(
      within(nav).getByRole('treeitem', { name: 'Subzillo' }),
    ).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('tab', { name: 'Board' }))
    expect(
      screen.getByRole('tab', { name: 'Board', selected: true }),
    ).toBeVisible()
  })

  it('opens a space from the sidebar as its own Home', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { name: /^Good / }, LAZY)
    const nav = screen.getByRole('navigation', { name: 'Secondary' })
    await user.click(within(nav).getByRole('treeitem', { name: 'BU-2' }))
    const main = screen.getByRole('main')
    expect(await within(main).findByText('BU-2', undefined, LAZY)).toBeVisible()
    expect(within(nav).getByRole('treeitem', { name: 'BU-2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  }, 30000)

  it('keeps the sign-in guard: a signed-out visitor cannot reach a project', async () => {
    renderApp('/projects/subzillo', { signedIn: false })
    expect(
      await screen.findByText('Welcome back!', undefined, LAZY),
    ).toBeVisible()
    expect(screen.queryByText('Logo Design')).toBeNull()
  })

  it('serves the Calendar on a real project route, sharing the List tasks', async () => {
    renderApp('/projects/subzillo/calendar')
    expect(
      await screen.findByRole(
        'tab',
        { name: 'Calendar', selected: true },
        LAZY,
      ),
    ).toBeVisible()
    expect(
      await screen.findByRole('button', { name: /^Logo Design, due/ }, LAZY),
    ).toBeVisible()
  }, 30000)

  it('says so for an unknown project instead of showing another one', async () => {
    renderApp('/projects/nope')
    expect(
      await screen.findByRole('heading', { name: 'Project not found' }, LAZY),
    ).toBeVisible()
  })
})
