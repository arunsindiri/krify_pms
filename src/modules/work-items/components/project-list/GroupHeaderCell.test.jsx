import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ProjectListScreen from '@/modules/work-items/components/ProjectListScreen'
import { buildProjectFields } from '@/modules/workspace/data/workspaceSource'

const FIELDS = buildProjectFields({
  statuses: [
    { id: 's-1', name: 'To Do', category: 'not_started', color: '#8A94A6' },
  ],
  priorities: [],
  itemTypes: [],
})

const VIEW = {
  sorting: null,
  filter: {},
  expanded: {},
  selected: {},
  columnState: { order: FIELDS.map((f) => f.id), visibility: {}, widths: {} },
}

const GROUPS = [
  { id: 'g-1', name: 'Group 1', itemCount: 0, version: 1 },
  { id: 'g-2', name: 'Group 2', itemCount: 0, version: 1 },
]

function renderList(props = {}) {
  return render(
    <ProjectListScreen
      project={{ id: 'p-1', code: 'PRJ', name: 'Demo' }}
      groups={GROUPS}
      items={[]}
      fields={FIELDS}
      view={VIEW}
      onViewChange={vi.fn()}
      onAddTask={vi.fn()}
      onAddSection={vi.fn()}
      onAddField={vi.fn()}
      onUpdateField={vi.fn()}
      onDeleteField={vi.fn()}
      onTaskAction={vi.fn()}
      onAddSubtask={vi.fn()}
      onDetailsChange={vi.fn()}
      onSectionAction={vi.fn()}
      onProjectAction={vi.fn()}
      {...props}
    />,
  )
}

describe('Asana-style List View group headers', () => {
  it('supports inline rename on click (Enter saves, Escape cancels), + task creation, 3-dot menu, and Add task empty row', async () => {
    const user = userEvent.setup()
    const onSectionAction = vi.fn()
    const onAddTask = vi.fn()
    renderList({ onSectionAction, onAddTask })

    // Inline rename: Escape cancels
    await user.click(screen.getByRole('button', { name: 'Group 1' }))
    const input = screen.getByLabelText('Rename section Group 1')
    expect(input).toHaveFocus()
    await user.clear(input)
    await user.type(input, 'Cancelled{Escape}')
    expect(onSectionAction).not.toHaveBeenCalled()

    // Inline rename: Enter commits
    await user.click(screen.getByRole('button', { name: 'Group 1' }))
    const input2 = screen.getByLabelText('Rename section Group 1')
    await user.clear(input2)
    await user.type(input2, 'Planning{Enter}')
    expect(onSectionAction).toHaveBeenCalledWith({
      type: 'rename',
      groupId: 'g-1',
      name: 'Planning',
    })

    // "+" button next to group opens inline task row for that group
    await user.click(
      screen.getByRole('button', { name: 'Add task to Group 1' }),
    )
    const taskInput = screen.getByLabelText('New task in Group 1')
    expect(taskInput).toHaveFocus()
    await user.type(taskInput, 'Write spec{Enter}')
    expect(onAddTask).toHaveBeenCalledWith({
      title: 'Write spec',
      groupId: 'g-1',
    })
    await user.keyboard('{Escape}')

    // Three-dot menu shows Rename and Delete
    await user.click(
      screen.getByRole('button', { name: 'Section actions for Group 1' }),
    )
    const menu = screen.getByRole('menu', {
      name: 'Section actions for Group 1',
    })
    expect(
      within(menu).getByRole('menuitem', { name: 'Rename section' }),
    ).toBeVisible()
    expect(
      within(menu).getByRole('menuitem', { name: 'Delete section' }),
    ).toBeVisible()
    await user.keyboard('{Escape}')

    // Empty group row displays clickable "Add task" instead of "No items in this group."
    expect(screen.queryByText('No items in this group.')).toBeNull()
    const grid = screen.getByRole('treegrid')
    const addTaskButtons = within(grid).getAllByRole('button', {
      name: 'Add task',
    })
    expect(addTaskButtons).toHaveLength(2)
    await user.click(addTaskButtons[1])
    expect(screen.getByLabelText('New task in Group 2')).toHaveFocus()
  })

  it('hides group editing and task creation controls when readOnly or lacking permissions', () => {
    renderList({
      readOnly: true,
      canCreateTask: false,
      canCreateSection: false,
    })

    expect(screen.queryByRole('button', { name: 'Group 1' })).toBeNull()
    expect(screen.getByText('Group 1')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Add task to Group 1' }),
    ).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Section actions for Group 1' }),
    ).toBeNull()
    expect(screen.getAllByText('No items in this group.')).toHaveLength(2)
  })
})
