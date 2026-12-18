import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EMPTY_HOME_DATA, HOME_DATA } from '@/dev/workspace/homeFixtures'
import CreateProjectDialog from '@/modules/workspace/components/CreateProjectDialog'
import WorkspaceHome from '@/modules/workspace/components/WorkspaceHome'

const NOW = new Date('2026-01-16T09:30:00')
const renderHome = (props = {}) =>
  render(
    <WorkspaceHome
      space={{ code: 'BU-1', name: 'BU-1' }}
      user={{ firstName: 'Vinodini' }}
      data={HOME_DATA}
      now={NOW}
      {...props}
    />,
  )

describe('WorkspaceHome (Figma 132:624)', () => {
  it('greets by the time of day and shows every card', () => {
    renderHome()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Good morning, Vinodini!',
    )
    expect(
      screen.getByText("Here's what's happening in BU-1 workspace."),
    ).toBeVisible()
    for (const name of [
      'Recent',
      'Docs',
      'Bookmarks',
      'Projects',
      'Resources',
      'Project Health',
      'Workload by Status',
    ]) {
      expect(
        screen.getByRole('region', { name: new RegExp(`^${name}`) }),
      ).toBeVisible()
    }
    expect(
      screen.getByRole('img', {
        name: /Project health: On Time 9, At Risk 3, Delayed 0/,
      }),
    ).toBeVisible()
    expect(
      within(screen.getByRole('region', { name: /^Resources/ })).getAllByRole(
        'progressbar',
      ),
    ).toHaveLength(4)
  })

  it('lists the projects in the shared DataGrid with their status, progress, due date and priority', () => {
    renderHome()
    const grid = screen.getByRole('grid', { name: 'Projects' })
    expect(within(grid).getByText('Roadscope Implementation')).toBeVisible()
    expect(
      within(grid)
        .getAllByRole('progressbar')
        .map((p) => p.getAttribute('aria-valuenow')),
    ).toEqual(['72', '46', '100', '18'])
    expect(within(grid).getByText('At Risk')).toBeVisible()
    expect(within(grid).getByText('Jan 15')).toBeVisible()
  })

  it('filters the projects by status and priority, and clears the filters', async () => {
    const user = userEvent.setup()
    renderHome()
    const grid = () => screen.getByRole('grid', { name: 'Projects' })
    await user.click(screen.getByRole('button', { name: 'Filters' }))
    await user.click(
      screen.getByRole('menuitemcheckbox', { name: 'Status: At Risk' }),
    )
    expect(within(grid()).queryByText('Roadscope Implementation')).toBeNull()
    expect(within(grid()).getByText('TuneConnect Platform')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Filters · 1' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Filters · 1' }))
    await user.click(screen.getByRole('menuitem', { name: 'Clear filters' }))
    expect(within(grid()).getByText('Roadscope Implementation')).toBeVisible()
  })

  it('removes a card and adds it back with Add Card', async () => {
    const user = userEvent.setup()
    renderHome()
    await user.click(screen.getByRole('button', { name: 'Docs options' }))
    await user.click(screen.getByRole('menuitem', { name: 'Remove card' }))
    expect(screen.queryByRole('region', { name: 'Docs' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add Card' }))
    await user.click(screen.getByRole('menuitem', { name: 'Docs' }))
    expect(screen.getByRole('region', { name: 'Docs' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Add Card' }))
    expect(
      screen.getByRole('menuitem', { name: 'All cards are shown' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('sorts the projects from the header and renders without row-selection checkboxes', async () => {
    const user = userEvent.setup()
    renderHome()
    const grid = () => screen.getByRole('grid', { name: 'Projects' })
    expect(within(grid()).queryAllByRole('checkbox')).toHaveLength(0)
    await user.click(
      within(
        within(grid()).getByRole('columnheader', { name: /Progress/ }),
      ).getByRole('button'),
    )
    const names = () =>
      within(grid())
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.textContent)
    expect(names()[0]).toContain('Chits Mobile App')
  })

  it('shows only the Overview: no project view tabs, no org dropdown, and uses the Krify logo asset', () => {
    renderHome({
      space: { code: 'ACME', name: 'Acme Corp' },
    })
    expect(screen.getByText('Acme Corp')).toBeVisible()
    expect(screen.getByText('Overview')).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('tablist')).toBeNull()
    for (const name of ['List', 'Board', 'Calendar', 'Gantt', 'Team', 'Docs'])
      expect(screen.queryByRole('tab', { name })).toBeNull()
    expect(screen.queryByRole('button', { name: 'View' })).toBeNull()
    const header = screen.getByText('Acme Corp').closest('div')
    expect(within(header).queryByRole('button')).toBeNull()
    expect(header.querySelector('svg')).toBeNull()
    const logo = header.querySelector('img')
    expect(logo).not.toBeNull()
    expect(logo).toHaveAttribute('src')
  })

  it('shows loading, error with retry, and empty states', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { rerender } = renderHome({ status: 'loading' })
    expect(screen.getByLabelText('Loading the dashboard')).toBeVisible()
    rerender(
      <WorkspaceHome
        space={{ code: 'B', name: 'BU-1' }}
        user={{ firstName: 'V' }}
        data={null}
        status="error"
        onRetry={onRetry}
        now={NOW}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    rerender(
      <WorkspaceHome
        space={{ code: 'B', name: 'BU-1' }}
        user={{ firstName: 'V' }}
        data={EMPTY_HOME_DATA}
        now={NOW}
      />,
    )
    expect(screen.getByText('Nothing to show in BU-1 yet.')).toBeVisible()
  })

  it('shows the Projects card Create project button only when onCreateProject is given', async () => {
    const user = userEvent.setup()
    const onCreateProject = vi.fn()
    const { rerender } = render(
      <WorkspaceHome
        space={{ code: 'B', name: 'BU-1' }}
        user={{ firstName: 'V' }}
        data={HOME_DATA}
        onCreateProject={onCreateProject}
        now={NOW}
      />,
    )
    const btn = screen.getByRole('button', { name: 'Create project' })
    expect(btn).toHaveAttribute('title', 'Create project')
    await user.click(btn)
    expect(onCreateProject).toHaveBeenCalledTimes(1)

    rerender(
      <WorkspaceHome
        space={{ code: 'B', name: 'BU-1' }}
        user={{ firstName: 'V' }}
        data={HOME_DATA}
        now={NOW}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Create project' })).toBeNull()
  })
})

describe('CreateProjectDialog (Figma 146:3914)', () => {
  const spaces = [
    { id: 's1', name: 'BU-1' },
    { id: 's2', name: 'Design' },
  ]

  it('requires a name, then reports the values: name, space and description', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    render(
      <CreateProjectDialog
        open
        onClose={() => {}}
        spaces={spaces}
        defaultSpaceId="s2"
        onCreate={onCreate}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Create Project' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(screen.getByText('Enter a project name.')).toBeVisible()
    expect(onCreate).not.toHaveBeenCalled()
    await user.type(screen.getByLabelText(/Project name/), '  Billing  ')
    expect(screen.getByLabelText('Space (location)')).toHaveValue('s2')
    await user.type(screen.getByLabelText('Description'), '  Billing portal  ')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(onCreate).toHaveBeenCalledWith({
      name: 'Billing',
      spaceId: 's2',
      description: 'Billing portal',
    })
  })

  it('shows a reason from the caller (nothing was created) and cancels', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <CreateProjectDialog
        open
        onClose={onClose}
        spaces={spaces}
        onCreate={() => {}}
        error="Nothing was created."
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was created.')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
  })
})
