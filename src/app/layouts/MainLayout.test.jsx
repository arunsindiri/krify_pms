import { act, render, screen, within } from '@testing-library/react'
import { useEffect, useState } from 'react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MainLayout from '@/app/layouts/MainLayout'

// Test-only routes: the layout is exercised as a pathless parent route.
function renderLayout(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<p>Home content</p>} />
          <Route path="/inside" element={<p>Inside content</p>} />
        </Route>
        <Route path="*" element={<p>Outside content</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const menuButton = () => screen.getByRole('button', { name: 'Navigation menu' })

describe('MainLayout', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  describe('composition', () => {
    it('renders the matched child route inside the single main landmark', () => {
      renderLayout('/inside')
      expect(screen.getAllByRole('main')).toHaveLength(1)
      expect(
        within(screen.getByRole('main')).getByText('Inside content'),
      ).toBeInTheDocument()
    })

    it('does not render routes declared outside of it', () => {
      renderLayout('/elsewhere')
      expect(screen.getByText('Outside content')).toBeInTheDocument()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByRole('main')).not.toBeInTheDocument()
    })

    it('renders the header and both navigation landmarks with distinct names', () => {
      renderLayout()
      expect(screen.getByRole('banner')).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Primary' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Secondary' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('heading', { level: 2, name: 'Krify PMS' }),
      ).toBeInTheDocument()
    })

    it('exposes only the confirmed Home destination', () => {
      renderLayout()
      const links = screen.getAllByRole('link', { name: 'Home' })
      expect(links).toHaveLength(2)
      for (const link of links) expect(link).toHaveAttribute('href', '/')
      const navLinks = screen
        .getAllByRole('navigation')
        .flatMap((nav) => within(nav).queryAllByRole('link'))
      expect(navLinks).toHaveLength(2)
      expect(screen.queryByText(/inbox/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/chat/i)).not.toBeInTheDocument()
    })

    it('shows the Figma header controls only as unavailable, with no data or handlers', async () => {
      const actor = userEvent.setup()
      renderLayout()
      const header = screen.getByRole('banner')
      const buttons = within(header).getAllByRole('button')
      expect(
        buttons.map((button) => button.getAttribute('aria-label')),
      ).toEqual([
        'Navigation menu',
        'Notifications, not available yet',
        'Invite member, not available yet',
        'Help, not available yet',
        'Account, not available yet',
      ])
      expect(buttons[0]).toBeEnabled()
      for (const button of buttons.slice(1)) expect(button).toBeDisabled()
      const search = within(header).getByRole('searchbox', {
        name: 'Search, not available yet',
      })
      expect(search).toBeDisabled()
      expect(within(header).queryByRole('search')).not.toBeInTheDocument()
      await actor.type(search, 'anything')
      expect(search).toHaveValue('')
      expect(header.querySelector('img')).toBeNull()
      expect(within(header).queryByText(/unread/i)).not.toBeInTheDocument()
    })
  })

  describe('areas in the primary rail, navigation of the area in the secondary sidebar', () => {
    const areas = [
      { id: 'home', label: 'Home', icon: () => null, to: '/' },
      {
        id: 'admin',
        label: 'Administration',
        icon: () => null,
        to: '/admin',
        end: false,
      },
    ]
    const items = [
      { id: 'a', label: 'Alpha', icon: () => null, to: '/admin', end: true },
      {
        id: 'b',
        label: 'Beta',
        icon: () => null,
        to: '/admin/beta',
        end: false,
      },
    ]
    const renderArea = (path = '/admin/beta/child') =>
      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route
              element={
                <MainLayout
                  primaryItems={areas}
                  navItems={items}
                  sidebarHeading="Administration"
                />
              }
            >
              <Route path="*" element={<p>page</p>} />
            </Route>
          </Routes>
        </MemoryRouter>,
      )

    it('shows both sidebars, with the area title and its own links', () => {
      renderArea()
      const primary = screen.getByRole('navigation', { name: 'Primary' })
      expect(
        within(primary).getByRole('link', { name: 'Administration' }),
      ).toBeInTheDocument()
      expect(
        within(primary).getByRole('link', { name: 'Home' }),
      ).toBeInTheDocument()
      const secondary = screen.getByRole('navigation', { name: 'Secondary' })
      expect(
        within(secondary).getByRole('heading', {
          level: 2,
          name: 'Administration',
        }),
      ).toBeInTheDocument()
      expect(
        within(secondary).getByRole('link', { name: 'Alpha' }),
      ).toBeInTheDocument()
    })

    it('marks the current area and the current link, sub-routes included', () => {
      renderArea()
      const primary = screen.getByRole('navigation', { name: 'Primary' })
      expect(
        within(primary).getByRole('link', { name: 'Administration' }),
      ).toHaveAttribute('aria-current', 'page')
      expect(
        within(primary).getByRole('link', { name: 'Home' }),
      ).not.toHaveAttribute('aria-current')
      const secondary = screen.getByRole('navigation', { name: 'Secondary' })
      expect(
        within(secondary).getByRole('link', { name: 'Beta' }),
      ).toHaveAttribute('aria-current', 'page')
      expect(
        within(secondary).getByRole('link', { name: 'Alpha' }),
      ).not.toHaveAttribute('aria-current')
    })
  })

  describe('route-derived active navigation', () => {
    it('marks Home current on its route in both navigations', () => {
      renderLayout('/')
      for (const link of screen.getAllByRole('link', { name: 'Home' })) {
        expect(link).toHaveAttribute('aria-current', 'page')
      }
    })

    it('marks nothing current on other routes', () => {
      renderLayout('/inside')
      for (const link of screen.getAllByRole('link', { name: 'Home' })) {
        expect(link).not.toHaveAttribute('aria-current')
      }
    })

    it('follows navigation through the router', async () => {
      const actor = userEvent.setup()
      const { container } = renderLayout('/inside')
      await actor.click(screen.getAllByRole('link', { name: 'Home' })[0])
      expect(screen.getByText('Home content')).toBeInTheDocument()
      expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(
        2,
      )
    })
  })

  describe('page content while navigation is open', () => {
    // Test-only page with local state, to prove the outlet is not remounted.
    const mounts = vi.fn()
    function StatefulPage() {
      const [count, setCount] = useState(0)
      useEffect(() => {
        mounts()
      }, [])
      return (
        <div>
          <button type="button" onClick={() => setCount((c) => c + 1)}>
            Count {count}
          </button>
          <label>
            Draft
            <input />
          </label>
        </div>
      )
    }

    it('keeps the routed page mounted with its state and unsaved input', async () => {
      const actor = userEvent.setup()
      mounts.mockClear()
      render(
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<StatefulPage />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      )
      await actor.click(screen.getByRole('button', { name: 'Count 0' }))
      await actor.type(screen.getByLabelText('Draft'), 'unsaved text')
      await actor.click(menuButton())
      await actor.click(menuButton())
      await actor.click(menuButton())
      await actor.keyboard('{Escape}')
      expect(
        screen.getByRole('button', { name: 'Count 1' }),
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Draft')).toHaveValue('unsaved text')
      expect(mounts).toHaveBeenCalledTimes(1)
    })

    it('never renders two elements with the same id while the panel is open', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.click(menuButton())
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
      expect(ids.length).toBeGreaterThan(0)
      expect(new Set(ids).size).toBe(ids.length)
    })
  })

  describe('skip link', () => {
    it('is the first focusable element and moves focus to main', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.tab()
      const skip = screen.getByRole('link', { name: 'Skip to main content' })
      expect(skip).toHaveFocus()
      expect(skip).toHaveAttribute('href', '#main-content')
      await actor.keyboard('{Enter}')
      expect(screen.getByRole('main')).toHaveFocus()
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    })
  })

  describe('navigation panel', () => {
    it('starts closed and names what the menu button controls', () => {
      renderLayout()
      expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
      expect(menuButton()).toHaveAttribute(
        'aria-controls',
        'app-navigation-panel',
      )
      expect(document.getElementById('app-navigation-panel')).toContainElement(
        screen.getByRole('navigation', { name: 'Secondary' }),
      )
      expect(
        screen.getAllByRole('navigation', { name: 'Primary' }),
      ).toHaveLength(1)
    })

    it('opens and closes with the menu button', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.click(menuButton())
      expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
      expect(
        screen.getAllByRole('navigation', { name: 'Primary' }),
      ).toHaveLength(2)
      await actor.click(menuButton())
      expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
      expect(
        screen.getAllByRole('navigation', { name: 'Primary' }),
      ).toHaveLength(1)
    })

    it('puts the panel before the content in keyboard order', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.click(menuButton())
      await actor.tab()
      expect(
        within(document.getElementById('app-navigation-panel')).getAllByRole(
          'link',
        )[0],
      ).toHaveFocus()
    })

    it('closes on Escape and returns focus to the menu button', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.click(menuButton())
      await actor.tab()
      await actor.keyboard('{Escape}')
      expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
      expect(menuButton()).toHaveFocus()
    })

    it('ignores Escape while closed', async () => {
      const actor = userEvent.setup()
      renderLayout()
      screen.getByRole('link', { name: 'Skip to main content' }).focus()
      await actor.keyboard('{Escape}')
      expect(menuButton()).not.toHaveFocus()
    })

    it('closes when a link inside it is chosen, and restores focus', async () => {
      const actor = userEvent.setup()
      renderLayout('/inside')
      await actor.click(menuButton())
      const panel = document.getElementById('app-navigation-panel')
      await actor.click(within(panel).getAllByRole('link', { name: 'Home' })[0])
      expect(screen.getByText('Home content')).toBeInTheDocument()
      expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
      expect(menuButton()).toHaveFocus()
    })

    it('stays open when something other than a link is clicked inside it', async () => {
      const actor = userEvent.setup()
      renderLayout()
      await actor.click(menuButton())
      await actor.click(
        screen.getByRole('heading', { name: 'Krify PMS', level: 2 }),
      )
      expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
    })

    it('closes when the viewport grows to the desktop width', async () => {
      const actor = userEvent.setup()
      let listener
      const query = {
        addEventListener: vi.fn((_, handler) => {
          listener = handler
        }),
        removeEventListener: vi.fn(),
      }
      vi.stubGlobal(
        'matchMedia',
        vi.fn(() => query),
      )
      const { unmount } = renderLayout()
      expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 64rem)')
      await actor.click(menuButton())
      act(() => listener({ matches: false }))
      expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
      act(() => listener({ matches: true }))
      expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
      unmount()
      expect(query.removeEventListener).toHaveBeenCalledWith('change', listener)
    })
  })

  // jsdom has no layout, so this pins the cause of the double scrollbar: every
  // scroll container is positioned, so absolutely positioned descendants (such
  // as visually hidden labels) are clipped by it, not by the shell.
  it('makes <main> and both sidebars positioned scroll containers', () => {
    renderLayout()
    expect(screen.getByRole('main')).toHaveClass('relative', 'overflow-y-auto')
    expect(screen.getByRole('navigation', { name: 'Primary' })).toHaveClass(
      'relative',
      'overflow-y-auto',
    )
  })
})
