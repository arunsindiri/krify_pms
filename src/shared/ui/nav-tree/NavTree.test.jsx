import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Plus } from 'lucide-react'
import NavTree from '@/shared/ui/nav-tree/NavTree'

const onMore = vi.fn()
const onAdd = vi.fn()
const NODES = [
  { id: 'a', label: 'Alpha', to: '/a' },
  {
    id: 'g',
    label: 'Group',
    to: '/g',
    actions: [
      { id: 'add', label: 'Add to Group', icon: Plus, onSelect: onAdd },
    ],
    menu: [{ id: 'open', label: 'Open it', onSelect: onMore }],
    children: [
      {
        id: 'c1',
        label: 'A very long child name that has to be cut short in the sidebar',
        to: '/g/1',
        children: [{ id: 'c1x', label: 'Deep', to: '/g/1/x' }],
      },
      { id: 'sk', kind: 'skeleton' },
      { id: 'note', kind: 'note', label: 'Nothing else' },
      { id: 'off', label: 'Unavailable', disabled: true, hint: 'Needs an API' },
    ],
  },
  {
    id: 'h',
    label: 'Heading',
    children: [{ id: 'h1', label: 'Inside', to: '/h/1' }],
  },
]

function Harness({ initial = {}, activeId }) {
  const [expanded, setExpanded] = useState(initial)
  return (
    <NavTree
      label="Test tree"
      nodes={NODES}
      activeId={activeId}
      expanded={expanded}
      onToggle={(id, open) => setExpanded((e) => ({ ...e, [id]: open }))}
    />
  )
}
const item = (name) => screen.getByRole('treeitem', { name })

describe('NavTree', () => {
  it('renders a labelled tree with levels, one tab stop and the current item', () => {
    render(<Harness initial={{ g: true }} activeId="a" />)
    expect(screen.getByRole('tree', { name: 'Test tree' })).toBeVisible()
    expect(item('Alpha')).toHaveAttribute('aria-current', 'page')
    expect(item('Alpha')).toHaveAttribute('tabindex', '0')
    expect(item('Group')).toHaveAttribute('tabindex', '-1')
    expect(item('Group')).toHaveAttribute('aria-expanded', 'true')
    expect(item(/A very long child/)).toHaveAttribute('aria-level', '2')
    expect(item(/A very long child/)).toHaveAttribute(
      'title',
      expect.stringContaining('very long'),
    )
    expect(item('Alpha')).not.toHaveAttribute('aria-expanded')
  })

  it('expands from the chevron without navigating, and the name stays a link', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.queryByRole('treeitem', { name: /A very long/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Expand Group' }))
    expect(item('Group')).toHaveAttribute('aria-expanded', 'true')
    expect(item('Group')).toHaveAttribute('href', '/g')
    expect(screen.getByRole('button', { name: 'Collapse Group' })).toBeVisible()
    // placeholders and disabled items
    expect(screen.getByText('Nothing else')).toBeVisible()
    expect(item('Unavailable')).toHaveAttribute('aria-disabled', 'true')
    expect(item('Unavailable')).toHaveAttribute('title', 'Needs an API')
    await user.click(screen.getByRole('button', { name: 'Collapse Group' }))
    expect(screen.queryByText('Nothing else')).toBeNull()
  })

  it('toggles a group heading by clicking its name', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(item('Heading'))
    expect(item('Inside')).toBeVisible()
  })

  it('moves with the keyboard: arrows, Right, Left, Home and End', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    item('Alpha').focus()
    await user.keyboard('{ArrowDown}')
    expect(item('Group')).toHaveFocus()
    await user.keyboard('{ArrowRight}') // expands
    expect(item('Group')).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{ArrowRight}') // into the first child
    expect(item(/A very long/)).toHaveFocus()
    await user.keyboard('{ArrowLeft}') // back to the parent
    expect(item('Group')).toHaveFocus()
    await user.keyboard('{ArrowLeft}') // collapses
    expect(item('Group')).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{End}')
    expect(item('Heading')).toHaveFocus()
    await user.keyboard('{Enter}') // a heading toggles on Enter
    expect(item('Heading')).toHaveAttribute('aria-expanded', 'true')
    await user.keyboard('{Home}')
    expect(item('Alpha')).toHaveFocus()
  })

  it('shows actions on focus, runs an action and opens the More menu from the keyboard', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    item('Group').focus()
    await user.click(screen.getByRole('button', { name: 'Add to Group' }))
    expect(onAdd).toHaveBeenCalled()
    item('Group').focus()
    await user.keyboard('{ContextMenu}')
    const menu = screen.getByRole('menu', { name: 'Group actions' })
    await user.click(within(menu).getByRole('menuitem', { name: 'Open it' }))
    expect(onMore).toHaveBeenCalled()
  })

  it('only offers a tab stop to an item that is visible', async () => {
    const user = userEvent.setup()
    render(<Harness initial={{ g: true }} />)
    item(/A very long/).focus()
    await user.click(screen.getByRole('button', { name: 'Collapse Group' }))
    // the focused child is gone: the tab stop falls back to the first item
    expect(item('Alpha')).toHaveAttribute('tabindex', '0')
  })
})
