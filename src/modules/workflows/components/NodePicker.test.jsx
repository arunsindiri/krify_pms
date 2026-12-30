import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import NodePicker from '@/modules/workflows/components/NodePicker'
import { SIDEBAR_GROUPS } from '@/modules/workflows/components/sidebarItems'
import { nodeType } from '@/modules/workflows/model/nodeCatalog'

const show = (mode, onPick = vi.fn()) => {
  render(<NodePicker mode={mode} onPick={onPick} onClose={vi.fn()} />)
  return onPick
}
const groupNames = () =>
  screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))

describe('NodePicker', () => {
  it('starts a workflow with the triggers, then offers the steps by category', () => {
    show('trigger')
    expect(groupNames()).toEqual(['Start the workflow'])
    cleanup()
    show('step')
    expect(groupNames()).toEqual([
      '1. Task management',
      '2. Status and workflow',
      '3. Assignment and teams',
      '4. Dates and reminders',
      '5. Scheduling and dependencies',
      '6. Custom fields',
      '7. Projects and reporting',
      '8. Conditions and flow',
    ])
  })

  it('adds the step that is clicked', async () => {
    const onPick = show('step')
    await userEvent.click(screen.getByRole('button', { name: /^Create task/ }))
    expect(onPick).toHaveBeenCalledWith('krify.create_task', undefined)
  })

  it('shows an item that is not built as "Coming soon" and not clickable', async () => {
    const waiting = SIDEBAR_GROUPS.flatMap((g) => g.items).filter(
      (i) => !i.type,
    )
    const onPick = show('any')
    const labels = screen.queryAllByText('Coming soon')
    expect(labels).toHaveLength(waiting.length)
    for (const label of labels) expect(label.closest('button')).toBeDisabled()
    if (labels[0]) await userEvent.click(labels[0])
    expect(onPick).not.toHaveBeenCalled()
  })

  it('only offers node types that exist', () => {
    for (const item of SIDEBAR_GROUPS.flatMap((g) => g.items))
      if (item.type) expect(nodeType(item.type), item.label).toBeTruthy()
  })

  it('finds steps by name', async () => {
    show('any')
    await userEvent.type(screen.getByRole('searchbox'), 'add tag')
    expect(groupNames()).toEqual(['1. Task management'])
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })
})
