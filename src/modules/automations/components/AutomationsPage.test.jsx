import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  SAMPLE_PROJECTS,
  buildSampleRules,
} from '@/dev/automations/sampleAutomations'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AutomationsPage from '@/modules/automations/components/AutomationsPage'
import { setAutomationSampleData } from '@/modules/automations/data/automationDb'
import { useCurrentUser } from '@/modules/auth'

vi.mock('@/modules/auth', async (importOriginal) => ({
  ...(await importOriginal()),
  useCurrentUser: vi.fn(),
}))

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <AutomationsPage />
    </QueryClientProvider>,
  )
}

// Rule rows of the table (the first row is the header).
const rows = () => screen.getAllByRole('row').slice(1)
const names = () =>
  rows().map((row) => within(row).getAllByRole('button')[0].textContent)
const rowOf = async (name) =>
  within((await screen.findByRole('button', { name })).closest('tr'))
// Opens a rule's "⋯" menu and chooses an item.
async function rowAction(user, name, item) {
  await user.click(screen.getByRole('button', { name: `${name} actions` }))
  await user.click(screen.getByRole('menuitem', { name: item }))
}
// Opens Filter > group and ticks a choice.
async function filterBy(user, group, choice) {
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  await user.click(screen.getByRole('menuitem', { name: group }))
  await user.click(screen.getByRole('menuitemcheckbox', { name: choice }))
}

beforeEach(() => {
  window.localStorage.clear()
  setAutomationSampleData({
    projects: SAMPLE_PROJECTS,
    buildRules: buildSampleRules,
  })
  vi.mocked(useCurrentUser).mockReturnValue({
    me: { user: { displayName: 'Asha Test' } },
  })
})

describe('AutomationsPage', () => {
  it('lists the sample automations with their steps', async () => {
    renderPage()
    expect(
      await screen.findByRole('button', {
        name: 'Send finished work to review',
      }),
    ).toBeInTheDocument()
    expect(rows()).toHaveLength(6)
    expect(
      screen.getByText(/^Task is moved to In review → Assign to Meera Nair/),
    ).toBeInTheDocument()
    for (const column of [
      'Name',
      'Owner',
      'Status',
      'Used by',
      'Last activity',
      'Last modified',
      'Created',
    ]) {
      expect(
        screen.getByRole('columnheader', { name: column }),
      ).toBeInTheDocument()
    }
  })

  it('filters by owner, project and status, sorts and searches', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })
    await filterBy(user, 'Used by', 'Chits Mobile App')
    expect(names()).toEqual([
      'Hand QA tasks to the tester',
      'Deadline reminder',
    ])
    await filterBy(user, 'Status', 'Paused')
    expect(names()).toEqual(['Deadline reminder'])
    await user.click(
      screen.getByRole('button', { name: 'Clear Used by: Chits Mobile App' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Clear Status: Paused' }),
    )
    expect(rows()).toHaveLength(6)

    await user.click(
      screen.getByRole('button', { name: 'Sort: Last modified (Newest)' }),
    )
    await user.click(
      screen.getByRole('menuitemcheckbox', { name: 'Name (A–Z)' }),
    )
    expect(names()).toEqual([...names()].sort((x, y) => x.localeCompare(y)))

    // Nothing here is owned by the signed-in person.
    await filterBy(user, 'Owner', 'Me')
    expect(
      screen.getByRole('heading', { name: 'No automations match' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    await user.click(screen.getByRole('button', { name: 'Search automations' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search automations' }),
      'deadline',
    )
    expect(names()).toEqual(['Deadline reminder'])
  })

  it('sorts by clicking the Name, Last activity, Last modified and Created headers', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })
    const header = (name) => screen.getByRole('columnheader', { name })
    const az = (list) => [...list].sort((x, y) => x.localeCompare(y))

    expect(header('Last modified')).toHaveAttribute('aria-sort', 'descending')

    await user.click(within(header('Name')).getByRole('button'))
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
    expect(header('Last modified')).toHaveAttribute('aria-sort', 'none')
    expect(names()).toEqual(az(names()))
    expect(
      screen.getByRole('button', { name: 'Sort: Name (A–Z)' }),
    ).toBeInTheDocument()

    await user.click(within(header('Name')).getByRole('button'))
    expect(header('Name')).toHaveAttribute('aria-sort', 'descending')
    expect(names()).toEqual(az(names()).reverse())
    expect(
      screen.getByRole('button', { name: 'Sort: Name (Z–A)' }),
    ).toBeInTheDocument()

    // Last activity: most recent run first, never-run rules last.
    await user.click(within(header('Last activity')).getByRole('button'))
    expect(names()[0]).toBe('Triage new tasks')
    expect(names().at(-1)).toBe('Hand QA tasks to the tester')

    await user.click(within(header('Created')).getByRole('button'))
    expect(
      screen.getByRole('button', { name: 'Sort: Creation time (Newest)' }),
    ).toBeInTheDocument()
    await user.click(within(header('Created')).getByRole('button'))
    expect(
      screen.getByRole('button', { name: 'Sort: Creation time (Oldest)' }),
    ).toBeInTheDocument()
    expect(names()[0]).toBe('Send finished work to review')
  })

  it('creates a rule on the workflow canvas', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })
    await user.click(
      screen.getAllByRole('button', { name: 'Create automation' })[0],
    )

    // Step 1: choose the project to watch.
    const picker = screen.getByRole('dialog', {
      name: 'Choose project to watch',
    })
    await user.type(
      within(picker).getByRole('searchbox', { name: 'Find a project' }),
      'zil',
    )
    await user.click(within(picker).getByRole('button', { name: /Subzillo/ }))

    // Step 2: the workflow editor, starting on the trigger list.
    const editor = screen.getByRole('dialog', { name: 'Create automation' })
    expect(within(editor).getByText('Subzillo')).toBeInTheDocument()
    await user.type(
      within(editor).getByRole('textbox', { name: 'Automation name' }),
      'Ship it',
    )
    await user.click(
      within(editor).getByRole('button', {
        name: 'Task is moved to a section',
      }),
    )
    await user.selectOptions(
      within(editor).getByRole('combobox', { name: 'Trigger section' }),
      'sec-qa',
    )
    // Choosing the trigger put an empty step under it, as in Asana.
    await user.click(
      within(editor).getByRole('button', { name: 'What happens next?' }),
    )
    await user.click(
      within(editor).getByRole('button', { name: 'Change priority to…' }),
    )
    await user.click(within(editor).getByRole('button', { name: 'Add action' }))
    await user.type(
      within(editor).getByRole('searchbox', { name: 'Search actions' }),
      'comment',
    )
    await user.click(
      within(editor).getByRole('button', { name: 'Add comment' }),
    )
    await user.type(
      within(editor).getByRole('textbox', { name: 'Action 2 comment' }),
      'Over to QA',
    )
    await user.click(within(editor).getByRole('button', { name: 'Publish' }))

    const row = await rowOf('Ship it')
    expect(row.getByText('Subzillo')).toBeInTheDocument()
    expect(
      row.getByText('Task is moved to QA → Set priority to High +1 more'),
    ).toBeInTheDocument()
    expect(row.getByText('Asha Test')).toBeInTheDocument()
    expect(row.getByText('Active')).toBeInTheDocument()
    expect(row.getByText('Automation hasn’t run yet')).toBeInTheDocument()
  })

  it('shows validation errors and keeps the editor open', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })
    await user.click(
      screen.getAllByRole('button', { name: 'Create automation' })[0],
    )
    await user.click(screen.getByRole('button', { name: /Roadscope/ }))
    const editor = screen.getByRole('dialog', { name: 'Create automation' })

    await user.click(within(editor).getByRole('button', { name: 'Publish' }))
    expect(
      within(editor).getByText('Add at least one action.'),
    ).toBeInTheDocument()

    await user.click(
      within(editor).getByRole('button', {
        name: 'Task is added to this project',
      }),
    )
    // No trigger settings, so the new empty step is selected right away.
    await user.click(
      within(editor).getByRole('button', { name: 'Add comment' }),
    )
    await user.click(within(editor).getByRole('button', { name: 'Publish' }))
    expect(within(editor).getByText('Enter the comment.')).toBeInTheDocument()

    await user.click(within(editor).getByRole('button', { name: 'Cancel' }))
    expect(
      screen.queryByRole('dialog', { name: 'Create automation' }),
    ).not.toBeInTheDocument()
  })

  it('lists every Asana trigger group and pans and zooms the canvas', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })
    await user.click(
      screen.getAllByRole('button', { name: 'Create automation' })[0],
    )
    await user.click(screen.getByRole('button', { name: /Roadscope/ }))
    const editor = screen.getByRole('dialog', { name: 'Create automation' })

    for (const group of [
      'Task moved',
      'Task field is changed',
      'Due date is…',
      'Start date is…',
      'Status is changed',
      'Added to task',
    ]) {
      expect(within(editor).getByText(group)).toBeInTheDocument()
    }
    for (const trigger of [
      'Task is added to this project',
      'Task is assigned',
      'Task type is changed',
      'Task name is changed',
      'Task description is changed',
      'Due date is changed',
      'Task is overdue',
      'Start date is changed',
      'Start date is approaching',
      'Start date has passed',
      'Approval status is changed',
      'Task is no longer blocked',
      'Task or all subtasks completion status is changed',
      'Attachment is added',
      'Collaborator is added',
    ]) {
      expect(
        within(editor).getByRole('button', { name: trigger }),
      ).toBeInTheDocument()
    }

    const canvas = within(editor).getByRole('region', {
      name: 'Workflow canvas',
    })
    expect(within(canvas).getByText('100%')).toBeInTheDocument()
    await user.click(within(canvas).getByRole('button', { name: 'Zoom in' }))
    expect(within(canvas).getByText('120%')).toBeInTheDocument()
    // A touchpad pinch arrives as Ctrl + wheel.
    fireEvent.wheel(canvas, { ctrlKey: true, deltaY: 50 })
    expect(within(canvas).queryByText('120%')).not.toBeInTheDocument()
    // Two-finger scroll moves the canvas without zooming.
    const flow = within(canvas)
      .getByText('Tasks in')
      .closest('[style*="translate"]')
    const before = flow.style.transform
    fireEvent.wheel(canvas, { deltaX: 30, deltaY: 40 })
    expect(flow.style.transform).not.toBe(before)
    await user.click(within(canvas).getByRole('button', { name: 'Reset view' }))
    expect(within(canvas).getByText('100%')).toBeInTheDocument()
  })

  it('reorders, duplicates and deletes steps from their ⋯ menu', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(
      await screen.findByRole('button', { name: 'Deadline reminder' }),
    )
    const editor = screen.getByRole('dialog', { name: 'Edit automation' })
    const steps = () =>
      within(editor)
        .getAllByRole('button', { pressed: false })
        .map((b) => b.textContent.replace(/^Trigger/, ''))
        .filter((t) => /^\d\. /.test(t))
    expect(steps()).toEqual([
      '1. Due date is 2 days away',
      expect.stringMatching(/^2\. Comment “Reminder/),
      '3. Set priority to High',
    ])

    await user.click(
      within(editor).getByRole('button', { name: 'Action 2 options' }),
    )
    await user.click(within(editor).getByRole('menuitem', { name: 'Move up' }))
    expect(steps()[1]).toBe('2. Set priority to High')

    await user.click(
      within(editor).getByRole('button', { name: 'Action 1 options' }),
    )
    await user.click(
      within(editor).getByRole('menuitem', { name: 'Duplicate' }),
    )
    expect(within(editor).getByText('3 of 5 actions')).toBeInTheDocument()

    await user.click(
      within(editor).getByRole('button', { name: 'Action 3 options' }),
    )
    await user.click(within(editor).getByRole('menuitem', { name: 'Delete' }))
    expect(within(editor).getByText('2 of 5 actions')).toBeInTheDocument()
  })

  it('pauses, edits and deletes a rule from its ⋯ menu', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: 'Triage new tasks' })

    await rowAction(user, 'Triage new tasks', 'Pause')
    await waitFor(async () =>
      expect(
        (await rowOf('Triage new tasks')).getByText('Paused'),
      ).toBeTruthy(),
    )

    await rowAction(user, 'Triage new tasks', 'Edit')
    const dialog = screen.getByRole('dialog', { name: 'Edit automation' })
    const name = within(dialog).getByRole('textbox', {
      name: 'Automation name',
    })
    await user.clear(name)
    await user.type(name, 'Triage v2')
    await user.click(
      within(dialog).getByRole('button', { name: 'Save changes' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Triage v2' }),
    ).toBeInTheDocument()

    await rowAction(user, 'Triage v2', 'Delete')
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Delete automation?' }),
      ).getByRole('button', { name: 'Delete' }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Triage v2' }),
      ).not.toBeInTheDocument(),
    )
    expect(rows()).toHaveLength(5)
  })

  it('duplicates, copies to a project, copies a link and resets', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue()
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })
    renderPage()
    await screen.findByRole('button', { name: 'Deadline reminder' })

    await rowAction(user, 'Deadline reminder', 'Duplicate')
    let dialog = screen.getByRole('dialog', { name: 'Create automation' })
    expect(
      within(dialog).getByRole('textbox', { name: 'Automation name' }),
    ).toHaveValue('Deadline reminder (copy)')
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }))
    expect(
      await screen.findByRole('button', { name: 'Deadline reminder (copy)' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Deadline reminder actions' }),
    )
    await user.click(screen.getByRole('menuitem', { name: 'Copy to project' }))
    await user.click(screen.getByRole('menuitem', { name: 'Subzillo' }))
    dialog = screen.getByRole('dialog', { name: 'Create automation' })
    expect(within(dialog).getByText('Subzillo')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await rowAction(user, 'Deadline reminder', 'Copy automation link')
    expect(writeText).toHaveBeenCalledWith(
      expect.stringMatching(/[?&]automation=/),
    )
    expect(
      await screen.findByText('Link to “Deadline reminder” copied'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset sample data' }))
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Reset sample data?' }),
      ).getByRole('button', { name: 'Reset' }),
    )
    await waitFor(() => expect(rows()).toHaveLength(6))
  })

  it('without sample data (production) says the backend is missing and offers no create', async () => {
    setAutomationSampleData({ projects: [], buildRules: () => [] })
    renderPage()
    expect(
      await screen.findByRole('heading', { name: 'No automations yet' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/automation backend isn’t connected yet/),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reset sample data' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create automation' }),
    ).toBeDisabled()
    expect(window.localStorage.length).toBe(0)
  })
})
