import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Home, LayoutGrid, Layers } from 'lucide-react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import PrimarySidebar from '@/app/layouts/PrimarySidebar'

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>
}

function renderSidebar(props) {
  return render(
    <MemoryRouter>
      <PrimarySidebar {...props} />
      <Location />
    </MemoryRouter>,
  )
}

const links = [
  { id: 'home', label: 'Home', icon: Home, to: '/' },
  { id: 'spaces', label: 'Spaces', icon: Layers, to: '/spaces' },
]

describe('PrimarySidebar', () => {
  it('is a navigation landmark with a default and a custom label', () => {
    const { unmount } = renderSidebar()
    expect(
      screen.getByRole('navigation', { name: 'Primary' }),
    ).toBeInTheDocument()
    unmount()
    renderSidebar({ label: 'Application' })
    expect(
      screen.getByRole('navigation', { name: 'Application' }),
    ).toBeInTheDocument()
  })

  it('renders only the brand mark when there are no items', () => {
    renderSidebar()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(
      screen.getByRole('navigation').querySelector('img'),
    ).toBeInTheDocument()
  })

  it('hides the brand mark from assistive technology and supports a custom or no mark', () => {
    const { rerender } = renderSidebar()
    const nav = screen.getByRole('navigation')
    expect(nav.querySelector('img').parentElement).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    rerender(
      <MemoryRouter>
        <PrimarySidebar brandMark="P" />
      </MemoryRouter>,
    )
    expect(screen.getByText('P')).toBeInTheDocument()
    rerender(
      <MemoryRouter>
        <PrimarySidebar brandMark={null} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('navigation')).toBeEmptyDOMElement()
  })

  describe('link items', () => {
    it('render as named links to real destinations, with decorative icons', () => {
      renderSidebar({ items: links })
      const home = screen.getByRole('link', { name: 'Home' })
      expect(home).toHaveAttribute('href', '/')
      expect(screen.getByRole('link', { name: 'Spaces' })).toHaveAttribute(
        'href',
        '/spaces',
      )
      expect(home.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getAllByRole('listitem')).toHaveLength(2)
    })

    it('mark only the active link with aria-current', () => {
      renderSidebar({ items: links, activeId: 'spaces' })
      expect(screen.getByRole('link', { name: 'Spaces' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute(
        'aria-current',
      )
    })

    it('follow the selection supplied by the parent', () => {
      const { rerender } = renderSidebar({ items: links, activeId: 'home' })
      const current = () =>
        screen
          .getAllByRole('link')
          .filter((link) => link.hasAttribute('aria-current'))
          .map((link) => link.getAttribute('aria-label'))
      expect(current()).toEqual(['Home'])
      rerender(
        <MemoryRouter>
          <PrimarySidebar items={links} activeId="spaces" />
        </MemoryRouter>,
      )
      expect(current()).toEqual(['Spaces'])
      rerender(
        <MemoryRouter>
          <PrimarySidebar items={links} />
        </MemoryRouter>,
      )
      expect(current()).toEqual([])
    })

    it('do not keep their own selection when activated', async () => {
      const actor = userEvent.setup()
      renderSidebar({ items: links, activeId: 'home' })
      await actor.click(screen.getByRole('link', { name: 'Spaces' }))
      expect(screen.getByTestId('location')).toHaveTextContent('/spaces')
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(screen.getByRole('link', { name: 'Spaces' })).not.toHaveAttribute(
        'aria-current',
      )
    })

    it('navigate with the keyboard', async () => {
      const actor = userEvent.setup()
      renderSidebar({ items: links })
      await actor.tab()
      expect(screen.getByRole('link', { name: 'Home' })).toHaveFocus()
      await actor.tab()
      await actor.keyboard('{Enter}')
      expect(screen.getByTestId('location')).toHaveTextContent('/spaces')
    })

    it('are unavailable when marked disabled', () => {
      renderSidebar({
        items: [{ ...links[1], disabled: true }],
        activeId: 'spaces',
      })
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Spaces' })).toBeDisabled()
    })
  })

  describe('action items', () => {
    it('render as buttons and call their action by click and keyboard', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        items: [{ id: 'apps', label: 'Apps', icon: LayoutGrid, onClick }],
      })
      const button = screen.getByRole('button', { name: 'Apps' })
      await actor.click(button)
      button.focus()
      await actor.keyboard('{Enter}')
      await actor.keyboard(' ')
      expect(onClick).toHaveBeenCalledTimes(3)
    })

    it('are never marked as the current page, even when their id is active', () => {
      renderSidebar({
        items: [
          { id: 'apps', label: 'Apps', icon: LayoutGrid, onClick: () => {} },
        ],
        activeId: 'apps',
      })
      expect(screen.getByRole('button', { name: 'Apps' })).not.toHaveAttribute(
        'aria-current',
      )
    })

    it('are unavailable, not silently inert, without an action or destination', async () => {
      const actor = userEvent.setup()
      renderSidebar({
        items: [{ id: 'apps', label: 'Apps', icon: LayoutGrid }],
      })
      const button = screen.getByRole('button', { name: 'Apps' })
      expect(button).toBeDisabled()
      await actor.tab()
      expect(button).not.toHaveFocus()
    })

    it('do not call a disabled action', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        items: [
          {
            id: 'apps',
            label: 'Apps',
            icon: LayoutGrid,
            onClick,
            disabled: true,
          },
        ],
      })
      await actor.click(screen.getByRole('button', { name: 'Apps' }))
      expect(onClick).not.toHaveBeenCalled()
    })
  })

  describe('footer group', () => {
    it('is rendered after the main group when provided', () => {
      renderSidebar({
        items: links,
        footerItems: [
          { id: 'more', label: 'More', icon: LayoutGrid, onClick: () => {} },
        ],
      })
      expect(screen.getAllByRole('list')).toHaveLength(2)
      const names = [
        ...screen.getByRole('navigation').querySelectorAll('[aria-label]'),
      ].map((element) => element.getAttribute('aria-label'))
      expect(names).toEqual(['Home', 'Spaces', 'More'])
    })

    it('is not rendered when empty', () => {
      renderSidebar({ items: links, footerItems: [] })
      expect(screen.getAllByRole('list')).toHaveLength(1)
    })

    it('can be the only group', () => {
      renderSidebar({
        footerItems: [
          { id: 'more', label: 'More', icon: LayoutGrid, onClick: () => {} },
        ],
      })
      expect(screen.getAllByRole('list')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument()
    })
  })
})
