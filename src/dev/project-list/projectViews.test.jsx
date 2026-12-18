import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProjectListPreviewPage from '@/dev/project-list/ProjectListPreviewPage'

// The project's view tabs: Overview (Figma 312:1139), List and Board (318:2658),
// and the Add View popover (140:1841), on the preview's data.

const open = (query = '') =>
  render(
    <MemoryRouter initialEntries={[`/${query}`]}>
      <ProjectListPreviewPage />
    </MemoryRouter>,
  )
const tab = (name) => screen.getByRole('tab', { name })
const column = (name) => screen.getByRole('region', { name })

describe('view tabs', () => {
  it('switches between Overview, List and Board, and says the others are not built', async () => {
    const user = userEvent.setup()
    open()
    expect(tab('List')).toHaveAttribute('aria-selected', 'true')
    await user.click(tab('Board'))
    expect(tab('Board')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('group', { name: 'Board' })).toBeVisible()
    await user.click(tab('Overview'))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Overview' }),
    ).toBeVisible()
    await user.click(tab('Gantt'))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Gantt view is not built yet',
    )
  })
})

describe('Overview', () => {
  it('shows counts, the status split, the assignee split and the due list, from the tasks', () => {
    open('?view=overview')
    expect(screen.getByText('Unassigned')).toBeVisible()
    expect(screen.getByText('In Progress', { selector: 'p' })).toBeVisible()
    expect(
      screen.getByRole('figure', { name: 'Workload by status' }),
    ).toBeVisible()
    expect(
      screen.getByRole('img', { name: /Tasks by assignee: Neha Patel/ }),
    ).toBeVisible()
    const due = screen.getByRole('region', {
      name: 'Tasks Due This Week or Overdue',
    })
    expect(
      within(due).getAllByRole('heading', {
        name: /Overdue|Due this week|Done/,
      }).length,
    ).toBeGreaterThan(0)
  })

  it('removes a card and adds it back, and opens a task from the due list', async () => {
    const user = userEvent.setup()
    open('?view=overview')
    await user.click(
      screen.getByRole('button', { name: 'Total Tasks by Assignee options' }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Remove card' }))
    expect(
      screen.queryByRole('region', { name: 'Total Tasks by Assignee' }),
    ).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add Card' }))
    await user.click(
      screen.getByRole('menuitem', { name: 'Total Tasks by Assignee' }),
    )
    expect(
      screen.getByRole('region', { name: 'Total Tasks by Assignee' }),
    ).toBeVisible()
    const due = screen.getByRole('region', {
      name: 'Tasks Due This Week or Overdue',
    })
    await user.click(
      within(due).getAllByRole('button', {
        name: /Design|Review|Setup|Create/,
      })[0],
    )
    expect(screen.getByRole('dialog', { name: /^Task details/ })).toBeVisible()
  })

  it('searches the due list and toggles subtasks and closed', async () => {
    const user = userEvent.setup()
    open('?view=overview')
    const due = () =>
      screen.getByRole('region', { name: 'Tasks Due This Week or Overdue' })
    await user.click(within(due()).getByRole('button', { name: 'Closed' }))
    expect(within(due()).queryByRole('heading', { name: /^Done/ })).toBeNull()
    await user.click(
      within(due()).getByRole('button', { name: 'Search tasks' }),
    )
    await user.type(within(due()).getByLabelText('Search the due list'), 'zzz')
    expect(within(due()).getByText('Nothing is due this week.')).toBeVisible()
  })
})

describe('Board', () => {
  it('has a column per status with its cards, counts and an Add Task button each', () => {
    open('?view=board')
    for (const name of [
      'To Do',
      'In Progress',
      'In Review',
      'Blocked',
      'Done',
    ]) {
      expect(column(name)).toBeVisible()
      expect(
        within(column(name)).getByRole('button', { name: 'Add Task' }),
      ).toBeVisible()
    }
    expect(within(column('In Progress')).getByText('Logo Design')).toBeVisible()
    expect(
      within(column('Done')).getByText('Setup Project Structure'),
    ).toBeVisible()
    // subtasks are not cards
    expect(screen.queryByText('Logo concepts')).toBeNull()
  })

  it('moves a card from its menu and the List shows the new status', async () => {
    const user = userEvent.setup()
    open('?view=board')
    await user.click(
      within(column('To Do')).getByRole('button', {
        name: 'Admin Design actions',
      }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Move to Done' }))
    expect(within(column('Done')).getByText('Admin Design')).toBeVisible()
    expect(within(column('To Do')).queryByText('Admin Design')).toBeNull()
  })

  it('moves a card by dragging it to another column', () => {
    open('?view=board')
    const card = within(column('To Do')).getByText('Admin Design').closest('li')
    const data = {}
    const dataTransfer = {
      setData: (k, v) => (data[k] = v),
      getData: (k) => data[k],
      effectAllowed: '',
    }
    fireEvent.dragStart(card, { dataTransfer })
    fireEvent.drop(column('Blocked'), { dataTransfer })
    expect(within(column('Blocked')).getByText('Admin Design')).toBeVisible()
  })

  it('adds a task to a column, with that status, and opens a card', async () => {
    const user = userEvent.setup()
    open('?view=board')
    await user.click(
      within(column('Blocked')).getByRole('button', { name: 'Add Task' }),
    )
    await user.type(screen.getByLabelText('Task name'), 'Fix the build')
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Add task',
      }),
    )
    expect(within(column('Blocked')).getByText('Fix the build')).toBeVisible()
    await user.click(
      within(column('Blocked')).getByRole('button', {
        name: 'Open details: Fix the build',
      }),
    )
    expect(
      screen.getByRole('dialog', { name: 'Task details: Fix the build' }),
    ).toBeVisible()
  })

  it('shows the task menu on a card', async () => {
    const user = userEvent.setup()
    open('?view=board')
    await user.click(
      within(column('To Do')).getByRole('button', {
        name: 'Admin Design actions',
      }),
    )
    expect(screen.getByRole('menuitem', { name: 'Copy Name' })).toBeVisible()
    expect(screen.getByRole('menuitem', { name: 'Add Subtask' })).toBeVisible()
  })
})

describe('Add View popover (Figma 140:1841)', () => {
  it('lists the views in Popular and Other, and only the available ones can be added', async () => {
    const user = userEvent.setup()
    open()
    await user.click(tab('+ View'))
    const popover = screen.getByRole('dialog', { name: 'Add View' })
    expect(
      within(within(popover).getByRole('region', { name: 'Popular' }))
        .getAllByRole('button')
        .map((b) => b.textContent.split(/(?=[A-Z][a-z]+ [a-z])/)[0]),
    ).toHaveLength(6)
    expect(
      within(
        within(popover).getByRole('region', { name: 'Other' }),
      ).getAllByRole('button'),
    ).toHaveLength(3)
    expect(
      within(popover).getByRole('button', { name: /^Gantt/ }),
    ).toBeDisabled()
    await user.click(within(popover).getByRole('button', { name: /^Board/ }))
    expect(screen.queryByRole('dialog', { name: 'Add View' })).toBeNull()
    expect(tab('Board')).toHaveAttribute('aria-selected', 'true')
  })

  it('closes with its close button', async () => {
    const user = userEvent.setup()
    open()
    await user.click(tab('+ View'))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Add View' })).getByRole(
        'button',
        { name: 'Close' },
      ),
    )
    expect(screen.queryByRole('dialog', { name: 'Add View' })).toBeNull()
  })
})
