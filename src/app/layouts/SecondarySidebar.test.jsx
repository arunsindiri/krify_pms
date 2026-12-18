import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FolderClosed, House } from 'lucide-react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import SecondarySidebar from '@/app/layouts/SecondarySidebar'

function Location() {
  return <p data-testid="location">{useLocation().pathname}</p>
}

function renderSidebar(props) {
  return render(
    <MemoryRouter>
      <SecondarySidebar {...props} />
      <Location />
    </MemoryRouter>,
  )
}

const sections = [
  {
    id: 'main',
    items: [
      { id: 'home', label: 'Home', icon: House, to: '/' },
      { id: 'tasks', label: 'My Tasks', icon: House, to: '/tasks' },
    ],
  },
  {
    id: 'spaces',
    heading: 'Spaces',
    items: [
      {
        id: 'space',
        label: 'BU-1',
        mark: 'K',
        to: '/spaces/bu-1',
        children: [
          { id: 'p1', label: 'Roadscope', icon: FolderClosed, to: '/p/1' },
          { id: 'p2', label: 'TuneConnect', icon: FolderClosed, to: '/p/2' },
        ],
      },
    ],
  },
]

describe('SecondarySidebar', () => {
  it('is a navigation landmark with a default and a custom name', () => {
    const { unmount } = renderSidebar()
    expect(
      screen.getByRole('navigation', { name: 'Secondary' }),
    ).toBeInTheDocument()
    unmount()
    renderSidebar({ label: 'Workspace' })
    expect(
      screen.getByRole('navigation', { name: 'Workspace' }),
    ).toBeInTheDocument()
  })

  it('renders an empty landmark when nothing is supplied', () => {
    renderSidebar()
    expect(screen.getByRole('navigation')).toBeEmptyDOMElement()
  })

  describe('heading', () => {
    it('renders the title as a level 2 heading', () => {
      renderSidebar({ heading: 'Krify PMS' })
      expect(
        screen.getByRole('heading', { level: 2, name: 'Krify PMS' }),
      ).toBeInTheDocument()
    })

    it('renders a named plus button only when its callback is supplied', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      const { rerender } = renderSidebar({
        heading: 'Krify PMS',
        headingAction: { label: 'Add to workspace' },
      })
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      rerender(
        <MemoryRouter>
          <SecondarySidebar
            heading="Krify PMS"
            headingAction={{ label: 'Add to workspace', onClick }}
          />
        </MemoryRouter>,
      )
      const button = screen.getByRole('button', { name: 'Add to workspace' })
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      await actor.click(button)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('has no heading or button without a heading', () => {
      renderSidebar({ headingAction: { label: 'Add', onClick: () => {} } })
      expect(screen.queryByRole('heading')).not.toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('sections', () => {
    it('render as lists, a section heading names its list', () => {
      renderSidebar({ sections })
      const lists = screen.getAllByRole('list')
      expect(screen.getByRole('list', { name: 'Spaces' })).toBeInTheDocument()
      expect(lists.length).toBe(3)
      expect(
        screen.getByRole('heading', { level: 3, name: 'Spaces' }),
      ).toBeInTheDocument()
    })

    it('can have no heading, and an empty section renders no list', () => {
      renderSidebar({
        sections: [
          { id: 'a', items: [] },
          { id: 'b', heading: 'Only heading' },
        ],
      })
      expect(screen.getByText('Only heading')).toBeInTheDocument()
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
    })

    it('render a section action only with a callback', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        sections: [
          {
            id: 's',
            heading: 'Spaces',
            action: { label: 'Create space', onClick },
          },
          {
            id: 't',
            heading: 'Other',
            action: { label: 'Create other' },
          },
        ],
      })
      expect(screen.getAllByRole('button')).toHaveLength(1)
      await actor.click(screen.getByRole('button', { name: 'Create space' }))
      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })

  describe('link items', () => {
    it('render as links with real destinations and decorative icons', () => {
      renderSidebar({ sections })
      const home = screen.getByRole('link', { name: 'Home' })
      expect(home).toHaveAttribute('href', '/')
      expect(home.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getByRole('link', { name: 'Roadscope' })).toHaveAttribute(
        'href',
        '/p/1',
      )
    })

    it('shows the space initial as a decorative tile, not in its name', () => {
      renderSidebar({ sections })
      const space = screen.getByRole('link', { name: 'BU-1' })
      expect(space).toHaveTextContent('KBU-1')
      expect(within(space).getByText('K')).toHaveAttribute(
        'aria-hidden',
        'true',
      )
    })

    it('lists children nested under their parent, one level only', () => {
      renderSidebar({
        sections: [
          {
            id: 's',
            items: [
              {
                id: 'space',
                label: 'BU-1',
                to: '/s',
                children: [
                  {
                    id: 'p',
                    label: 'Roadscope',
                    to: '/p',
                    children: [{ id: 'deep', label: 'Too deep', to: '/d' }],
                  },
                ],
              },
            ],
          },
        ],
      })
      const nested = screen.getAllByRole('list')[1]
      expect(
        within(nested).getByRole('link', { name: 'Roadscope' }),
      ).toBeInTheDocument()
      expect(screen.queryByText('Too deep')).not.toBeInTheDocument()
    })

    it('mark only the active link, at any level, with aria-current', () => {
      const { rerender } = renderSidebar({ sections, activeId: 'p2' })
      const current = () =>
        screen
          .getAllByRole('link')
          .filter((link) => link.hasAttribute('aria-current'))
          .map((link) => link.textContent)
      expect(current()).toEqual(['TuneConnect'])
      rerender(
        <MemoryRouter>
          <SecondarySidebar sections={sections} activeId="home" />
        </MemoryRouter>,
      )
      expect(current()).toEqual(['Home'])
      rerender(
        <MemoryRouter>
          <SecondarySidebar sections={sections} />
        </MemoryRouter>,
      )
      expect(current()).toEqual([])
    })

    it('do not keep their own selection when activated', async () => {
      const actor = userEvent.setup()
      renderSidebar({ sections, activeId: 'home' })
      await actor.click(screen.getByRole('link', { name: 'My Tasks' }))
      expect(screen.getByTestId('location')).toHaveTextContent('/tasks')
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(
        screen.getByRole('link', { name: 'My Tasks' }),
      ).not.toHaveAttribute('aria-current')
    })

    it('are reached in reading order with the keyboard', async () => {
      const actor = userEvent.setup()
      renderSidebar({ sections })
      const order = []
      for (let i = 0; i < 5; i += 1) {
        await actor.tab()
        order.push(document.activeElement.textContent)
      }
      expect(order).toEqual([
        'Home',
        'My Tasks',
        'KBU-1',
        'Roadscope',
        'TuneConnect',
      ])
      await actor.keyboard('{Enter}')
      expect(screen.getByTestId('location')).toHaveTextContent('/p/2')
    })
  })

  describe('action items', () => {
    it('render as buttons, called by click and keyboard', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        sections: [
          { id: 's', items: [{ id: 'x', label: 'Filters', onClick }] },
        ],
      })
      const button = screen.getByRole('button', { name: 'Filters' })
      await actor.click(button)
      button.focus()
      await actor.keyboard('{Enter}')
      await actor.keyboard(' ')
      expect(onClick).toHaveBeenCalledTimes(3)
    })

    it('are never marked current, even when their id is active', () => {
      renderSidebar({
        sections: [
          {
            id: 's',
            items: [{ id: 'x', label: 'Filters', onClick: () => {} }],
          },
        ],
        activeId: 'x',
      })
      expect(
        screen.getByRole('button', { name: 'Filters' }),
      ).not.toHaveAttribute('aria-current')
    })
  })

  describe('unavailable items', () => {
    it('are disabled buttons without a destination or action', async () => {
      const actor = userEvent.setup()
      renderSidebar({
        sections: [{ id: 's', items: [{ id: 'x', label: 'Favorites' }] }],
      })
      const button = screen.getByRole('button', { name: 'Favorites' })
      expect(button).toBeDisabled()
      await actor.tab()
      expect(button).not.toHaveFocus()
    })

    it('cannot navigate even when a destination is supplied', async () => {
      const actor = userEvent.setup()
      renderSidebar({
        sections: [
          {
            id: 's',
            items: [
              { id: 'x', label: 'Reports', to: '/reports', disabled: true },
            ],
          },
        ],
        activeId: 'x',
      })
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      const button = screen.getByRole('button', { name: 'Reports' })
      expect(button).toBeDisabled()
      expect(button).not.toHaveAttribute('aria-current')
      await actor.click(button)
      expect(screen.getByTestId('location')).toHaveTextContent('/')
    })

    it('cannot call an action even when one is supplied', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        sections: [
          {
            id: 's',
            items: [{ id: 'x', label: 'Filters', onClick, disabled: true }],
          },
        ],
      })
      await actor.click(screen.getByRole('button', { name: 'Filters' }))
      expect(onClick).not.toHaveBeenCalled()
    })
  })

  describe('row actions', () => {
    const withAction = (action) => [
      {
        id: 's',
        items: [{ id: 'space', label: 'BU-1', to: '/s', action }],
      },
    ]

    it('render a named plus button next to the row and call it', async () => {
      const actor = userEvent.setup()
      const onClick = vi.fn()
      renderSidebar({
        sections: withAction({ label: 'Add project to BU-1', onClick }),
      })
      await actor.click(
        screen.getByRole('button', { name: 'Add project to BU-1' }),
      )
      expect(onClick).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('location')).toHaveTextContent('/')
    })

    it('are not rendered without a callback', () => {
      renderSidebar({ sections: withAction({ label: 'Add project' }) })
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('stay available when their row is disabled, by documented design', async () => {
      const actor = userEvent.setup()
      const onRow = vi.fn()
      const onAction = vi.fn()
      renderSidebar({
        sections: [
          {
            id: 's',
            items: [
              {
                id: 'space',
                label: 'BU-1',
                to: '/s',
                onClick: onRow,
                disabled: true,
                action: { label: 'Add project', onClick: onAction },
              },
            ],
          },
        ],
      })
      const row = screen.getByRole('button', { name: 'BU-1' })
      const action = screen.getByRole('button', { name: 'Add project' })
      expect(row).toBeDisabled()
      expect(row).not.toContainElement(action)
      await actor.click(row)
      await actor.click(action)
      expect(onRow).not.toHaveBeenCalled()
      expect(onAction).toHaveBeenCalledTimes(1)
      expect(screen.getByTestId('location')).toHaveTextContent('/')
    })

    it('keep the row link and the action as separate tab stops', async () => {
      const actor = userEvent.setup()
      renderSidebar({
        sections: withAction({ label: 'Add project', onClick: () => {} }),
      })
      await actor.tab()
      expect(screen.getByRole('link', { name: 'BU-1' })).toHaveFocus()
      await actor.tab()
      expect(screen.getByRole('button', { name: 'Add project' })).toHaveFocus()
    })
  })
})
