import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProjectListPreviewPage from '@/dev/project-list/ProjectListPreviewPage'

const open = (query = '') =>
  render(
    <MemoryRouter initialEntries={[`/${query}`]}>
      <ProjectListPreviewPage />
    </MemoryRouter>,
  )
const grid = () => screen.getByRole('treegrid', { name: 'Tasks' })

describe('Project List screen (preview data)', () => {
  it('shows the project header, view tabs, toolbar and grouped tasks', () => {
    open()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Subzillo' }),
    ).toBeVisible()
    expect(
      screen.getByRole('tab', { name: 'List', selected: true }),
    ).toBeVisible()
    for (const name of [
      'Add task',
      'Filter',
      'Sort',
      'Options',
      'Search tasks',
    ]) {
      expect(screen.getByRole('button', { name })).toBeVisible()
    }
    expect(within(grid()).getByText('UI/UX')).toBeVisible()
    expect(within(grid()).getByText('Setup Project Structure')).toBeVisible()
    expect(within(grid()).getByText('Logo concepts')).toBeVisible() // expanded subtask
  })

  it('adds a task and a section', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Add task' }))
    await user.type(screen.getByLabelText('Task name'), 'Write tests')
    await user.click(screen.getAllByRole('button', { name: 'Add task' }).at(-1))
    expect(within(grid()).getByText('Write tests')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Add Section' }))
    await user.type(screen.getByLabelText('Section name'), 'Launch')
    await user.click(screen.getByRole('button', { name: 'Add section' }))
    expect(within(grid()).getByText('Launch')).toBeVisible()
  })

  it('opens the task context menu and deletes a task after confirming', async () => {
    const user = userEvent.setup()
    open()
    await user.pointer({
      keys: '[MouseRight]',
      target: within(grid()).getByText('Admin Design'),
    })
    const menu = screen.getByRole('menu', { name: 'Task Admin Design' })
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((i) => i.textContent),
    ).toEqual([
      'Copy Name',
      'Paste',
      'Open Task',
      'Open in New Tab',
      'Copy Task Link',
      'Move To',
      'Duplicate',
      'Create New Task Below',
      'Add Subtask',
      'Convert To',
      'Archive',
      'Delete',
    ])
    // listed in the design but not available: no behaviour defined, no API
    for (const name of ['Paste', 'Convert To', 'Archive']) {
      expect(within(menu).getByRole('menuitem', { name })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
    }
    await user.click(within(menu).getByRole('menuitem', { name: 'Delete' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(within(grid()).queryByText('Admin Design')).toBeNull()
  })

  it('sorts from the Sort menu and filters by priority', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Sort' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Due date' }))
    const dates = () =>
      within(grid())
        .getAllByText(/^(Jan|Feb) \d\d$/)
        .map((n) => n.textContent)
    await user.click(screen.getByRole('button', { name: 'Sort' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Due date/ })) // descending
    expect(dates()[0]).toBe('Jan 24')
    await user.click(screen.getByRole('button', { name: 'Filter' }))
    await user.selectOptions(screen.getByLabelText('Priority'), 'low')
    expect(within(grid()).getByText('Integrate APIs')).toBeVisible()
    expect(within(grid()).queryByText('Admin Design')).toBeNull()
  })

  it('adds a column from Options through the Add column menu', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Options' }))
    await user.click(screen.getByRole('menuitem', { name: 'Add column…' }))
    await user.click(screen.getByRole('button', { name: 'Numbers' }))
    await user.type(screen.getByLabelText('Column name'), 'Budget')
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Add column',
      }),
    )
    expect(
      within(grid()).getByRole('columnheader', { name: /Budget/ }),
    ).toBeVisible()
  })

  it('shows project actions and favorites the project', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: 'Project actions' }))
    expect(
      within(screen.getByRole('menu', { name: 'Project actions' }))
        .getAllByRole('menuitem')
        .map((i) => i.textContent),
    ).toContain('Delete')
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Add to favorites' }))
    expect(
      screen.getByRole('button', { name: 'Remove from favorites' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('has loading, error and empty states', () => {
    const loading = open('?scenario=loading')
    expect(screen.getByRole('status')).toBeVisible()
    loading.unmount()
    const error = open('?scenario=error')
    expect(screen.getByText('The tasks could not be loaded.')).toBeVisible()
    error.unmount()
    open('?scenario=empty')
    expect(grid()).toBeVisible()
    expect(screen.queryByRole('button', { name: /Filter/ })).toBeNull()
  })
})
