import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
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

  it('creates a rule with several actions', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })
    await user.click(
      screen.getAllByRole('button', { name: 'Create automation' })[0],
    )

    const dialog = screen.getByRole('dialog', { name: 'Create automation' })
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Name (optional)' }),
      'Ship it',
    )
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Project' }),
      'subzillo',
    )
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Trigger' }),
      'task_moved',
    )
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Trigger section' }),
      'sec-qa',
    )
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Action 1' }),
      'set_priority',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Add action' }))
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Action 2' }),
      'add_comment',
    )
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Action 2 comment' }),
      'Over to QA',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create automation' }),
    )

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

  it('shows validation errors and keeps the dialog open', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { name: 'Triage new tasks' })
    await user.click(
      screen.getAllByRole('button', { name: 'Create automation' })[0],
    )
    const dialog = screen.getByRole('dialog', { name: 'Create automation' })
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Action 1' }),
      'add_comment',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Create automation' }),
    )
    expect(within(dialog).getByText('Enter the comment.')).toBeInTheDocument()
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
      name: 'Name (optional)',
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
      within(dialog).getByRole('textbox', { name: 'Name (optional)' }),
    ).toHaveValue('Deadline reminder (copy)')
    await user.click(
      within(dialog).getByRole('button', { name: 'Create automation' }),
    )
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
