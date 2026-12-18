import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BoardView from '@/modules/work-items/components/board/BoardView'
import ManageColumnsDialog from '@/modules/work-items/components/columns/ManageColumnsDialog'
import DeleteGroupDialog from '@/modules/work-items/components/project-list/DeleteGroupDialog'
import ManageStatusesDialog from '@/modules/work-items/components/project-list/ManageStatusesDialog'

const GROUPS = [
  { id: 'g-1', name: 'Backlog', itemCount: 2, version: 1 },
  { id: 'g-2', name: 'Sprint 1', itemCount: 0, version: 1 },
]

const STATUSES = [
  {
    id: 's-1',
    name: 'To Do',
    category: 'not_started',
    color: '#8A94A6',
    showOnBoard: true,
    isDefault: true,
    itemCount: 3,
    version: 1,
  },
  {
    id: 's-2',
    name: 'Done',
    category: 'completed',
    color: '#12B76A',
    showOnBoard: true,
    isDefault: false,
    itemCount: 0,
    version: 1,
  },
]

describe('DeleteGroupDialog', () => {
  it('requires selecting moveItemsTo when the group has work items', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(
      <DeleteGroupDialog
        group={GROUPS[0]}
        groups={GROUPS}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    )
    const select = screen.getByLabelText('Move work items to')
    expect(select).toHaveValue('g-2')
    await user.click(screen.getByRole('button', { name: 'Delete section' }))
    expect(onConfirm).toHaveBeenCalledWith({
      group: GROUPS[0],
      moveItemsTo: 'g-2',
    })
  })

  it('prevents deleting the last remaining group', () => {
    render(
      <DeleteGroupDialog
        group={GROUPS[0]}
        groups={[GROUPS[0]]}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    )
    expect(
      screen.getByText('Every project must keep at least one section.'),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Delete section' }),
    ).toBeDisabled()
  })
})

describe('ManageStatusesDialog', () => {
  it('creates a new status with category and hex color, and locks category when in use', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    render(
      <ManageStatusesDialog
        open
        statuses={STATUSES}
        canManage
        onClose={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />,
    )

    // Edit s-1 (itemCount = 3) -> category select should be disabled
    await user.click(screen.getByRole('button', { name: 'Edit To Do' }))
    expect(screen.getByLabelText('Category')).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    // Add status
    await user.click(screen.getByRole('button', { name: 'Add status' }))
    await user.type(screen.getByLabelText('Status name'), 'QA')
    await user.selectOptions(screen.getByLabelText('Category'), 'in_progress')
    await user.click(
      screen.getByRole('button', { name: 'Select colour #E67E22' }),
    )
    const form = screen.getByLabelText('Status name').closest('form')
    await user.click(within(form).getByRole('button', { name: 'Add status' }))
    expect(onCreate).toHaveBeenCalledWith({
      name: 'QA',
      category: 'in_progress',
      color: '#E67E22',
      showOnBoard: true,
    })
  })

  it('shows loading state, initial error state with retry, and refresh error banner preserving cached statuses', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    const { rerender } = render(
      <ManageStatusesDialog
        open
        statuses={[]}
        statusesState={{
          isPending: true,
          isError: false,
          hasData: false,
          refetch,
        }}
        canManage
        onClose={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Loading statuses')

    rerender(
      <ManageStatusesDialog
        open
        statuses={[]}
        statusesState={{
          isPending: false,
          isError: true,
          error: new Error('Network error'),
          hasData: false,
          refetch,
        }}
        canManage
        onClose={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />,
    )
    expect(screen.getByText('Could not load statuses')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledTimes(1)

    rerender(
      <ManageStatusesDialog
        open
        statuses={STATUSES}
        statusesState={{
          isPending: false,
          isError: true,
          error: new Error('Network error'),
          hasData: true,
          refetch,
        }}
        canManage
        onClose={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMove={vi.fn()}
      />,
    )
    expect(screen.getByText('To Do')).toBeVisible()
    expect(
      screen.getByText('Could not refresh statuses. Showing last loaded data.'),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(refetch).toHaveBeenCalledTimes(2)
  })
})

describe('ManageColumnsDialog status routing & BoardView column drag-and-drop', () => {
  it('routes Edit Status to onManageStatuses while keeping custom column editing on onEdit', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onManageStatuses = vi.fn()
    const fields = [
      { id: 'title', label: 'Name', type: 'text' },
      { id: 'status', label: 'Status', type: 'status' },
      { id: 'notes', label: 'Notes', type: 'text' },
    ]
    render(
      <ManageColumnsDialog
        fields={fields}
        visibility={{}}
        onClose={vi.fn()}
        onEdit={onEdit}
        onToggleVisible={vi.fn()}
        onDelete={vi.fn()}
        onManageStatuses={onManageStatuses}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Edit Status' }))
    expect(onManageStatuses).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Edit Notes' }))
    expect(onEdit).toHaveBeenCalledWith(fields[2])
  })

  it('reorders status columns via drag-and-drop when permitted', () => {
    const onMoveColumn = vi.fn()
    const fields = [
      { id: 'title', label: 'Name', type: 'text' },
      { id: 'status', label: 'Status', type: 'status' },
    ]
    const board = {
      field: fields[1],
      columns: [
        { id: 's-1', label: 'To Do', color: '#8A94A6', items: [] },
        { id: 's-2', label: 'Done', color: '#12B76A', items: [] },
      ],
    }
    render(
      <BoardView
        board={board}
        fields={fields}
        ctx={{ fields, people: [], links: [] }}
        menuFor={() => []}
        onOpen={vi.fn()}
        onMove={vi.fn()}
        onAddTask={vi.fn()}
        canMoveColumn
        onMoveColumn={onMoveColumn}
      />,
    )

    const todoHeader = screen
      .getByRole('region', { name: 'To Do' })
      .querySelector('header')
    const doneSection = screen.getByRole('region', { name: 'Done' })
    expect(todoHeader).toHaveAttribute('draggable', 'true')

    const dataTransfer = {
      effectAllowed: 'none',
      setData: vi.fn(),
      getData: vi.fn(),
    }
    fireEvent.dragStart(todoHeader, { dataTransfer })
    fireEvent.dragOver(doneSection, { dataTransfer })
    fireEvent.drop(doneSection, { dataTransfer })

    expect(onMoveColumn).toHaveBeenCalledWith('s-1', 's-2')
  })
})
