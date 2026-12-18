import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Menu, { MenuList } from '@/shared/ui/Menu'

const items = (onSelect = vi.fn()) => [
  { id: 'a', label: 'Alpha', onSelect },
  { id: 'b', label: 'Beta', disabled: true },
  { id: 'c', label: 'Gamma', checked: true, separatorBefore: true },
  { id: 'd', label: 'Delta', danger: true },
]
const renderMenu = (props) =>
  render(
    <>
      <p>outside</p>
      <Menu
        label="Actions"
        items={items(props?.onSelect)}
        renderTrigger={(trigger) => <button {...trigger}>Open</button>}
      />
    </>,
  )

describe('Menu', () => {
  it('opens on click, links the trigger to the list and focuses the first item', async () => {
    const user = userEvent.setup()
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'Open' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).not.toHaveAttribute('aria-controls')
    await user.click(trigger)
    const menu = screen.getByRole('menu', { name: 'Actions' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    // the id the trigger points at exists, on the list
    expect(trigger.getAttribute('aria-controls')).toBe(menu.id)
    expect(menu.id).not.toBe('')
    expect(screen.getByRole('menuitem', { name: 'Alpha' })).toHaveFocus()
  })

  it('closes when the trigger is clicked again (and does not reopen)', async () => {
    const user = userEvent.setup()
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'Open' })
    await user.click(trigger)
    await user.click(trigger)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on an outside press, on Escape (returning focus) and on Tab', async () => {
    const user = userEvent.setup()
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'Open' })
    await user.click(trigger)
    await user.click(screen.getByText('outside'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.keyboard('{Tab}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('moves with the arrow keys, Home and End, skipping disabled items', async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.keyboard('{ArrowDown}') // Beta is disabled: lands on Gamma
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Gamma' }),
    ).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Delta' })).toHaveFocus()
    await user.keyboard('{ArrowDown}') // wraps
    expect(screen.getByRole('menuitem', { name: 'Alpha' })).toHaveFocus()
    await user.keyboard('{ArrowUp}') // wraps back
    expect(screen.getByRole('menuitem', { name: 'Delta' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('menuitem', { name: 'Alpha' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitem', { name: 'Delta' })).toHaveFocus()
  })

  it('chooses an item with Enter or a click, closes, and ignores disabled items', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    renderMenu({ onSelect })
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open' }))
    const disabled = screen.getByRole('menuitem', { name: 'Beta' })
    expect(disabled).toHaveAttribute('aria-disabled', 'true')
    await user.click(disabled)
    expect(screen.getByRole('menu')).toBeInTheDocument() // still open
  })

  it('exposes checked items as menuitemcheckbox', async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Gamma' }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.getAllByRole('separator')).toHaveLength(1)
  })
})

describe('MenuList as a context menu', () => {
  it('opens at fixed coordinates and reports closing', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <MenuList
        label="Row"
        items={items()}
        position={{ x: 40, y: 60 }}
        onClose={onClose}
      />,
    )
    expect(screen.getByRole('menu', { name: 'Row' })).toHaveStyle({
      position: 'fixed',
      left: '40px',
      top: '60px',
    })
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledWith(true)
  })
})

// jsdom has no layout, so the geometry is supplied: the trigger group, the
// panel's own size and the viewport. The assertions are about the rules (below
// the anchor, flipped when short of room, inside the viewport), not pixels.
describe('Menu placement', () => {
  const rect = (left, top, width, height) => ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  })
  const place = async ({ anchor, panel = [224, 120], viewport, align }) => {
    vi.stubGlobal('innerWidth', viewport[0])
    vi.stubGlobal('innerHeight', viewport[1])
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function () {
        if (this.getAttribute('role') === 'menu')
          return rect(0, 0, panel[0], panel[1])
        if (this.dataset.anchor) return rect(...anchor)
        return rect(0, 0, 0, 0)
      },
    )
    const user = userEvent.setup()
    render(
      <div data-anchor="group">
        <Menu
          label="Actions"
          align={align}
          getAnchor={() => document.querySelector('[data-anchor]')}
          items={items()}
          renderTrigger={(trigger) => <button {...trigger}>Open</button>}
        />
      </div>,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    return screen.getByRole('menu')
  }

  it('renders above the page (a portal), so no scroll area clips it', async () => {
    const menu = await place({
      anchor: [100, 50, 110, 32],
      viewport: [1000, 800],
    })
    expect(menu.parentElement).toBe(document.body)
  })

  it('opens below the anchor group, lined up with its start edge', async () => {
    const menu = await place({
      anchor: [16, 50, 110, 32],
      viewport: [1000, 800],
      align: 'start',
    })
    expect(menu.style.left).toBe('16px')
    expect(menu.style.top).toBe('86px') // anchor bottom (82) + the 4 px gap
  })

  it('never leaves the viewport: an end-aligned menu on a left-edge anchor is kept on screen', async () => {
    const menu = await place({
      anchor: [16, 50, 40, 32],
      viewport: [1000, 800],
    })
    expect(parseFloat(menu.style.left)).toBeGreaterThanOrEqual(8)
  })

  it('flips above the anchor when there is no room below', async () => {
    const menu = await place({
      anchor: [100, 700, 110, 32],
      viewport: [1000, 800],
      align: 'start',
    })
    expect(parseFloat(menu.style.top)).toBeLessThan(700)
    expect(parseFloat(menu.style.top) + 120).toBeLessThanOrEqual(800 - 8)
  })
})
