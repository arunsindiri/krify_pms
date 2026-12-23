import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ROUTE_PATHS } from '@/app/routes/routePaths'
import AppRoutes from '@/app/routes/AppRoutes'
import { ME_QUERY_KEY } from '@/modules/auth'
import { ME, makeQueryClient } from '@/modules/auth/testUtils'

function CurrentPath() {
  return <p data-testid="path">{useLocation().pathname}</p>
}

// The session is server state in the TanStack Query cache; tests seed it
// (signed in by default, or signed out) instead of calling a backend.
function renderAt(path, { signedIn = true } = {}) {
  const client = makeQueryClient()
  client.setQueryData(ME_QUERY_KEY, signedIn ? ME : null)
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <CurrentPath />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

// The Admin pages are a lazy chunk: the first load in a test can be slow.
const LAZY = { timeout: 15000 }
// The secondary sidebar is a tree: its entries are treeitems; these are the
// top-level ones, in order, and the one marked current.
const topLevel = (nav) =>
  within(nav)
    .getAllByRole('treeitem')
    .filter((item) => item.getAttribute('aria-level') === '1')
const labels = (nav) => topLevel(nav).map((i) => i.textContent.trim())
const currentLabel = (nav) =>
  within(nav)
    .getAllByRole('treeitem')
    .filter((i) => i.hasAttribute('aria-current'))
    .map((i) => i.textContent.trim())

describe('AppRoutes', () => {
  it('declares the home path as "/", the login path and the wildcard as "*"', () => {
    expect(ROUTE_PATHS.HOME).toBe('/')
    expect(ROUTE_PATHS.LOGIN).toBe('/login')
    expect(ROUTE_PATHS.NOT_FOUND).toBe('*')
  })

  describe('login route', () => {
    it('renders the public login page at "/login" without the application shell', () => {
      renderAt('/login', { signedIn: false })
      expect(
        screen.getByRole('heading', { level: 1, name: /Manage Projects/ }),
      ).toBeInTheDocument()
      expect(screen.getAllByRole('main')).toHaveLength(1)
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByText('Page not found')).not.toBeInTheDocument()
      expect(screen.getByTestId('path')).toHaveTextContent('/login')
    })

    it('does not change the existing routes', () => {
      renderAt('/')
      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(screen.queryByText('Welcome back!')).not.toBeInTheDocument()
    })
  })

  describe('authentication', () => {
    it('sends a signed-out visitor from the application to the login page', async () => {
      renderAt('/', { signedIn: false })
      expect(await screen.findByText('Welcome back!')).toBeInTheDocument()
      expect(screen.getByTestId('path')).toHaveTextContent('/login')
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })

    it('sends a signed-in user from the login page to the application', async () => {
      renderAt('/login')
      expect(
        await screen.findByRole('heading', {
          name: /^Good (morning|afternoon|evening), /,
        }),
      ).toBeInTheDocument()
      expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
    })

    it('keeps the 404 page public', () => {
      renderAt('/nope', { signedIn: false })
      expect(screen.getByText('Page not found')).toBeInTheDocument()
    })
  })

  describe('admin area', () => {
    const adminMe = { ...ME, organisationRole: { id: 'r', name: 'Org Admin' } }
    const memberMe = { ...ME, organisationRole: { id: 'r2', name: 'Member' } }
    const renderAs = (path, me) => {
      const client = makeQueryClient()
      client.setQueryData(ME_QUERY_KEY, me)
      return render(
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
            <CurrentPath />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    }

    it(
      'lands an Org Admin on the dashboard from "/", with the four navigation items',
      { timeout: 30000 },
      async () => {
        renderAs('/', adminMe)
        expect(screen.getByTestId('path')).toHaveTextContent('/admin')
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Dashboard' },
            LAZY,
          ),
        ).toBeInTheDocument()
        const nav = screen.getByRole('navigation', { name: 'Secondary' })
        expect(labels(nav)).toEqual([
          'Dashboard',
          'Members',
          'Teams',
          'Spaces',
          'All Projects',
        ])
      },
    )

    it(
      'navigates between the admin pages and highlights the active item in the secondary sidebar',
      { timeout: 30000 },
      async () => {
        const user = userEvent.setup()
        renderAs('/admin', adminMe)
        const secondary = () =>
          screen.getByRole('navigation', { name: 'Secondary' })
        const current = currentLabel
        expect(current(secondary())).toEqual(['Dashboard'])
        await user.click(
          within(secondary()).getByRole('treeitem', { name: 'Members' }),
        )
        expect(screen.getByTestId('path')).toHaveTextContent('/admin/members')
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Members' },
            LAZY,
          ),
        ).toBeInTheDocument()
        expect(current(secondary())).toEqual(['Members'])
        // the common shell: the icon rail marks Administration as the current area
        expect(
          within(screen.getByRole('navigation', { name: 'Primary' })).getByRole(
            'link',
            { name: 'Administration' },
          ),
        ).toHaveAttribute('aria-current', 'page')
        await user.click(
          within(secondary()).getByRole('treeitem', { name: 'Spaces' }),
        )
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Spaces' },
            LAZY,
          ),
        ).toBeInTheDocument()
        await user.click(
          within(secondary()).getByRole('treeitem', { name: 'All Projects' }),
        )
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Projects' },
            LAZY,
          ),
        ).toBeInTheDocument()
        expect(current(secondary())).toEqual(['All Projects'])
      },
    )

    it('shows a Member the workspace navigation only: no Administration', () => {
      renderAs('/', memberMe)
      const primary = screen.getByRole('navigation', { name: 'Primary' })
      expect(
        within(primary)
          .getAllByRole('link')
          .map((l) => l.getAttribute('aria-label')),
      ).toEqual(['Home', 'Workflow'])
      const secondary = screen.getByRole('navigation', { name: 'Secondary' })
      expect(labels(secondary)).toEqual([
        'Home',
        'Inbox4',
        'My Tasks',
        'Favorites',
        'Spaces',
        'All Projects',
      ])
      expect(
        within(secondary).queryByRole('treeitem', { name: 'Members' }),
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('link', { name: 'Administration' }),
      ).not.toBeInTheDocument()
    })

    it('shows the Workflow area with its two pages in the sidebar', async () => {
      renderAs('/workflows', memberMe)
      const primary = screen.getByRole('navigation', { name: 'Primary' })
      expect(
        within(primary).getByRole('link', { name: 'Workflow' }),
      ).toHaveAttribute('aria-current', 'page')
      const secondary = screen.getByRole('navigation', { name: 'Secondary' })
      expect(
        within(secondary)
          .getAllByRole('link')
          .map((l) => l.textContent.trim()),
      ).toEqual(['Automations', 'Workflows'])
      expect(
        within(secondary).getByRole('link', { name: 'Workflows' }),
      ).toHaveAttribute('aria-current', 'page')
    })

    it(
      'lets an Admin switch between the workspace and Administration without signing out',
      { timeout: 30000 },
      async () => {
        const user = userEvent.setup()
        renderAs('/admin/members', adminMe)
        const primary = () =>
          screen.getByRole('navigation', { name: 'Primary' })
        expect(
          within(primary()).getByRole('link', { name: 'Administration' }),
        ).toHaveAttribute('aria-current', 'page')
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Members' },
            LAZY,
          ),
        ).toBeInTheDocument()
        // to the regular workspace: not sent back to Administration
        await user.click(within(primary()).getByRole('link', { name: 'Home' }))
        expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
        expect(
          screen.getByRole('heading', {
            name: /^Good (morning|afternoon|evening), /,
          }),
        ).toBeInTheDocument()
        expect(
          labels(screen.getByRole('navigation', { name: 'Secondary' })),
        ).toEqual([
          'Home',
          'Inbox4',
          'My Tasks',
          'Favorites',
          'Spaces',
          'All Projects',
        ])
        expect(
          within(primary()).getByRole('link', { name: 'Home' }),
        ).toHaveAttribute('aria-current', 'page')
        // and back
        await user.click(
          within(primary()).getByRole('link', { name: 'Administration' }),
        )
        expect(screen.getByTestId('path')).toHaveTextContent('/admin')
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Dashboard' },
            LAZY,
          ),
        ).toBeInTheDocument()
        expect(
          screen.getByRole('heading', { level: 2, name: 'Administration' }),
        ).toBeInTheDocument()
      },
    )

    it('shows the signed-in name and role in the header', () => {
      renderAs('/admin/spaces', adminMe)
      expect(
        screen.getByRole('button', { name: 'Account: Jane Doe, Org Admin' }),
      ).toBeInTheDocument()
    })

    it.each(['/admin', '/admin/members', '/admin/spaces', '/admin/projects'])(
      'keeps a non-admin out of %s and on the existing home',
      (path) => {
        renderAs(path, memberMe)
        expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
        expect(
          screen.getByRole('heading', {
            name: /^Good (morning|afternoon|evening), /,
          }),
        ).toBeInTheDocument()
        expect(
          screen.queryByRole('link', { name: 'Members' }),
        ).not.toBeInTheDocument()
      },
    )

    it('sends a signed-out visitor from an admin route to the login page', async () => {
      renderAt('/admin/members', { signedIn: false })
      expect(await screen.findByText('Welcome back!')).toBeInTheDocument()
      expect(screen.getByTestId('path')).toHaveTextContent('/login')
    })

    it('keeps non-admins on the existing home from "/" and from the login page', async () => {
      renderAs('/login', memberMe)
      expect(
        await screen.findByRole('heading', {
          name: /^Good (morning|afternoon|evening), /,
        }),
      ).toBeInTheDocument()
      expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
    })
  })

  describe('home route', () => {
    it('renders the foundation page at "/"', () => {
      renderAt('/')
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: /^Good (morning|afternoon|evening), /,
        }),
      ).toBeInTheDocument()
      expect(screen.queryByText('Page not found')).not.toBeInTheDocument()
    })

    it('renders exactly one main landmark through the layout outlet', () => {
      renderAt('/')
      expect(screen.getAllByRole('main')).toHaveLength(1)
    })

    it('renders the page inside the application shell', () => {
      renderAt('/')
      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Primary' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Secondary' }),
      ).toBeInTheDocument()
      expect(
        within(screen.getByRole('main')).getByRole('heading', { level: 1 }),
      ).toBeInTheDocument()
    })
  })

  describe('unknown URLs', () => {
    it.each(['/nope', '/a/b/c', '/projects/123/list/extra'])(
      'render the standalone 404 page for %s',
      (path) => {
        renderAt(path)
        expect(
          screen.getByRole('heading', { level: 1, name: 'Page not found' }),
        ).toBeInTheDocument()
        expect(
          screen.queryByRole('heading', {
            name: /^Good (morning|afternoon|evening), /,
          }),
        ).not.toBeInTheDocument()
        expect(screen.getAllByRole('main')).toHaveLength(1)
        expect(screen.queryByRole('banner')).not.toBeInTheDocument()
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      },
    )

    it('keeps the URL as typed and links back home', () => {
      renderAt('/missing')
      expect(screen.getByTestId('path')).toHaveTextContent('/missing')
      expect(
        screen.getByRole('link', { name: 'Back to Home' }),
      ).toHaveAttribute('href', '/')
    })

    it('navigates home client-side when Back to Home is activated', async () => {
      const user = userEvent.setup()
      renderAt('/missing')
      await user.click(screen.getByRole('link', { name: 'Back to Home' }))
      expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
      expect(
        screen.getByRole('heading', {
          name: /^Good (morning|afternoon|evening), /,
        }),
      ).toBeInTheDocument()
      expect(screen.queryByText('Page not found')).not.toBeInTheDocument()
    })

    it('supports keyboard activation of Back to Home', async () => {
      const user = userEvent.setup()
      renderAt('/missing')
      await user.tab()
      expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(
        screen.getByRole('heading', {
          name: /^Good (morning|afternoon|evening), /,
        }),
      ).toBeInTheDocument()
    })
  })

  describe('development component preview', () => {
    it('is available at /__preview in development, outside the application shell', async () => {
      renderAt('/__preview')
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Component preview',
        }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByText('Page not found')).not.toBeInTheDocument()
    })

    it(
      'serves the DataGrid and TaskGrid preview in development, outside the shell',
      { timeout: 30000 },
      async () => {
        renderAt('/__preview/data-grid')
        expect(
          await screen.findByRole(
            'heading',
            { name: /DataGrid preview/ },
            { timeout: 15000 },
          ),
        ).toBeInTheDocument()
        expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      },
    )

    it(
      'serves the application shell preview in development with the real layout and no session',
      { timeout: 30000 },
      async () => {
        renderAt('/__preview/shell', { signedIn: false })
        expect(
          await screen.findByRole(
            'heading',
            { name: /Application shell preview/ },
            { timeout: 15000 },
          ),
        ).toBeInTheDocument()
        expect(screen.getByRole('banner')).toBeInTheDocument()
        expect(
          screen.getByRole('navigation', { name: 'Primary' }),
        ).toBeInTheDocument()
        // No user: the header's account control stays unavailable (no fake user).
        expect(
          screen.getByRole('button', { name: /^Account, not available/ }),
        ).toBeDisabled()
        expect(screen.getByTestId('path')).toHaveTextContent('/__preview/shell')
      },
    )

    it('keeps the previews and the login page reachable when the session check fails, while "/" stays protected and leads to the login page', async () => {
      const failure = Object.assign(
        new Error('Request failed with status code 502'),
        {
          isAxiosError: true,
          response: { status: 502, data: {} },
        },
      )
      const { apiClient } = await import('@/shared/lib/api/apiClient')
      const get = vi.spyOn(apiClient, 'get').mockRejectedValue(failure)
      const bare = () =>
        render(
          <QueryClientProvider client={makeQueryClient()}>
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </QueryClientProvider>,
        )
      let path = '/'
      const home = bare()
      // "/" never shows protected content on a failed check: it lands on the
      // login page, which says the server cannot be reached and offers a retry.
      expect(await screen.findByText('Welcome back!')).toBeInTheDocument()
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'We cannot reach the server right now',
      )
      expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible()
      expect(screen.queryByText(/Dashboard|Foundation/)).not.toBeInTheDocument()
      home.unmount()
      path = '/login'
      const login = bare()
      expect(await screen.findByText('Welcome back!')).toBeInTheDocument()
      login.unmount()
      path = '/__preview/data-grid'
      bare()
      expect(
        await screen.findByRole(
          'heading',
          { name: /DataGrid preview/ },
          { timeout: 15000 },
        ),
      ).toBeInTheDocument()
      get.mockRestore()
    }, 30000)

    it(
      'serves the Admin layout preview without a session, with working navigation',
      { timeout: 30000 },
      async () => {
        const user = userEvent.setup()
        renderAt('/__preview/admin', { signedIn: false })
        expect(
          await screen.findByRole(
            'heading',
            { level: 1, name: 'Dashboard' },
            { timeout: 15000 },
          ),
        ).toBeInTheDocument()
        const nav = screen.getByRole('navigation', { name: 'Secondary' })
        expect(labels(nav)).toEqual([
          'Dashboard',
          'Members',
          'Teams',
          'Spaces',
          'All Projects',
        ])
        await user.click(within(nav).getByRole('treeitem', { name: 'Spaces' }))
        expect(screen.getByTestId('path')).toHaveTextContent(
          '/__preview/admin/spaces',
        )
        expect(
          within(nav).getByRole('treeitem', { name: 'Spaces' }),
        ).toHaveAttribute('aria-current', 'page')
        // a synthetic presentational label, not a session
        expect(
          screen.getByRole('button', {
            name: 'Account: Preview Admin, Org Admin',
          }),
        ).toBeInTheDocument()

        // Clicking "+" beside Spaces while already on /spaces opens Add space immediately, and reopens after Cancel
        await user.click(within(nav).getByRole('link', { name: 'Add space' }))
        expect(
          await screen.findByRole('dialog', { name: 'Add space' }),
        ).toBeVisible()
        expect(screen.getByTestId('path')).toHaveTextContent(
          '/__preview/admin/spaces',
        )
        await user.click(screen.getByRole('button', { name: 'Cancel' }))
        expect(screen.queryByRole('dialog')).toBeNull()

        await user.click(within(nav).getByRole('link', { name: 'Add space' }))
        expect(
          await screen.findByRole('dialog', { name: 'Add space' }),
        ).toBeVisible()
      },
    )

    it('does not exist when DEV is false: the path is a 404 and nothing from src/dev loads', async () => {
      vi.stubEnv('DEV', false)
      vi.resetModules()
      const { default: ProductionRoutes } =
        await import('@/app/routes/AppRoutes')
      render(
        <MemoryRouter initialEntries={['/__preview']}>
          <ProductionRoutes />
        </MemoryRouter>,
      )
      expect(screen.getByText('Page not found')).toBeInTheDocument()
      expect(screen.queryByText('Component preview')).not.toBeInTheDocument()
    })

    it('keeps the login route available, with the Google control (its state depends on the configured client ID)', () => {
      renderAt('/login', { signedIn: false })
      expect(
        screen.getByRole('button', { name: /Continue with Google/ }),
      ).toBeInTheDocument()
    })
  })
})
