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

const rows = () =>
  within(screen.getByRole('list')).getAllByRole('heading', { level: 3 })
const names = () => rows().map((h) => h.textContent)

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
      await screen.findByRole('heading', {
        name: 'Send finished work to review',
      }),
    ).toBeInTheDocument()
    expect(rows()).toHaveLength(6)
    expect(
      screen.getByText('When: Task is moved to In review'),
    ).toBeInTheDocument()
    expect(screen.getByText('1. Assign to Meera Nair')).toBeInTheDocument()
  })

  it('filters by project and status', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Project' }),
      'chits',
    )
    expect(names()).toEqual([
      'Hand QA tasks to the tester',
      'Deadline reminder',
    ])
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Status' }),
      'paused',
    )
    expect(names()).toEqual(['Deadline reminder'])
    await user.type(
      screen.getByRole('searchbox', { name: 'Search automations' }),
      'zzz',
    )
    expect(
      screen.getByRole('heading', { name: 'No automations match' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(rows()).toHaveLength(6)
  })

  it('creates a rule on the workflow canvas', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })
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

    const row = within(
      (await screen.findByRole('heading', { name: 'Ship it' })).closest('li'),
    )
    expect(row.getByText('Subzillo')).toBeInTheDocument()
    expect(row.getByText('When: Task is moved to QA')).toBeInTheDocument()
    expect(row.getByText('1. Set priority to High')).toBeInTheDocument()
    expect(row.getByText('2. Comment “Over to QA”')).toBeInTheDocument()
    expect(
      row.getByText(/Asha Test · 0 runs · Not run yet/),
    ).toBeInTheDocument()
  })

  it('shows validation errors and keeps the editor open', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })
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
    await screen.findByRole('heading', { name: 'Triage new tasks' })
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
      await screen.findByRole('button', { name: 'Edit Deadline reminder' }),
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

  it('pauses, edits and deletes a rule', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })

    const toggle = screen.getByRole('switch', {
      name: 'Pause Triage new tasks',
    })
    await user.click(toggle)
    await waitFor(() =>
      expect(
        screen.getByRole('switch', { name: 'Turn on Triage new tasks' }),
      ).toHaveAttribute('aria-checked', 'false'),
    )

    await user.click(
      screen.getByRole('button', { name: 'Edit Triage new tasks' }),
    )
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
      await screen.findByRole('heading', { name: 'Triage v2' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete Triage v2' }))
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Delete automation?' }),
      ).getByRole('button', {
        name: 'Delete',
      }),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Triage v2' }),
      ).not.toBeInTheDocument(),
    )
    expect(rows()).toHaveLength(5)
  })

  it('duplicates a rule and resets the sample data', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Deadline reminder' })
    await user.click(
      screen.getByRole('button', { name: 'Duplicate Deadline reminder' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Create automation' })
    expect(
      within(dialog).getByRole('textbox', { name: 'Automation name' }),
    ).toHaveValue('Deadline reminder (copy)')
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }))
    expect(
      await screen.findByRole('heading', { name: 'Deadline reminder (copy)' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset sample data' }))
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Reset sample data?' }),
      ).getByRole('button', {
        name: 'Reset',
      }),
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
